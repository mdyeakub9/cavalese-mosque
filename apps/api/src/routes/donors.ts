import { Router } from 'express';
import { z } from 'zod';
import { prisma, type Prisma } from '../db.js';
import { audit } from '../lib/audit.js';
import { canWrite } from '../lib/auth.js';
import { HttpError, idParam } from '../lib/http.js';
import { repriceFutureDues, syncDonorDues } from '../lib/ledger.js';

export const donorsRouter = Router();

const donorBody = z.object({
  name: z.string().trim().min(1),
  phone: z.string().trim().nullish(),
  email: z.string().trim().toLowerCase().email().nullish().or(z.literal('').transform(() => null)),
  groupId: z.number().int().positive().nullish(),
  type: z.enum(['MONTHLY', 'ONE_TIME']),
  monthlyAmountCents: z.number().int().positive().nullish(),
  /** "YYYY-MM" — first month a monthly donor owes */
  startMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).nullish(),
  active: z.boolean().optional(),
  note: z.string().trim().nullish(),
});

function toData(body: Partial<z.infer<typeof donorBody>>) {
  const { startMonth, ...rest } = body;
  return {
    ...rest,
    ...(startMonth !== undefined ? { startMonth: startMonth ? new Date(`${startMonth}-01T00:00:00Z`) : null } : {}),
  };
}

function validateMonthly(d: { type?: string; monthlyAmountCents?: number | null; startMonth?: unknown }) {
  if (d.type === 'MONTHLY' && (!d.monthlyAmountCents || !d.startMonth)) {
    throw new HttpError(400, 'Monthly donors need a monthly amount and a start month');
  }
}

donorsRouter.get('/', async (req, res) => {
  const q = z
    .object({
      search: z.string().trim().optional(),
      groupId: z.coerce.number().int().optional(),
      type: z.enum(['MONTHLY', 'ONE_TIME']).optional(),
      active: z.enum(['true', 'false']).optional(),
    })
    .parse(req.query);
  const where: Prisma.DonorWhereInput = {
    ...(q.groupId ? { groupId: q.groupId } : {}),
    ...(q.type ? { type: q.type } : {}),
    ...(q.active ? { active: q.active === 'true' } : {}),
    ...(q.search
      ? { OR: [{ name: { contains: q.search, mode: 'insensitive' } }, { phone: { contains: q.search } }] }
      : {}),
  };
  const donors = await prisma.donor.findMany({
    where,
    orderBy: { name: 'asc' },
    include: { group: { select: { id: true, name: true } } },
  });
  // Unpaid totals per donor, so the list can show "3 months due".
  const dues = await prisma.monthlyDue.groupBy({
    by: ['donorId'],
    where: { status: { not: 'PAID' }, donorId: { in: donors.map((d) => d.id) } },
    _count: true,
    _sum: { expectedCents: true, paidCents: true },
  });
  const byDonor = new Map(dues.map((d) => [d.donorId, d]));
  res.json(
    donors.map((d) => {
      const due = byDonor.get(d.id);
      return {
        ...d,
        unpaidMonths: due?._count ?? 0,
        unpaidCents: due ? (due._sum.expectedCents ?? 0) - (due._sum.paidCents ?? 0) : 0,
      };
    }),
  );
});

donorsRouter.get('/:id', async (req, res) => {
  const id = idParam(req);
  const donor = await prisma.donor.findUniqueOrThrow({
    where: { id },
    include: {
      group: { select: { id: true, name: true } },
      transactions: {
        orderBy: { date: 'desc' },
        take: 100,
        include: { category: { select: { name: true } } },
      },
      dues: { orderBy: [{ year: 'desc' }, { month: 'desc' }] },
    },
  });
  const totalGivenCents = await prisma.transaction.aggregate({
    where: { donorId: id, kind: 'INCOME' },
    _sum: { amountCents: true },
  });
  res.json({ ...donor, totalGivenCents: totalGivenCents._sum.amountCents ?? 0 });
});

donorsRouter.post('/', canWrite, async (req, res) => {
  // No defaults in the shared schema: on PATCH a missing field must stay unchanged.
  const body = donorBody.extend({ type: donorBody.shape.type.default('ONE_TIME') }).parse(req.body);
  validateMonthly(body);
  const donor = await prisma.donor.create({ data: { ...toData(body), name: body.name } as Prisma.DonorUncheckedCreateInput });
  await syncDonorDues(prisma, donor.id);
  await audit(prisma, { userId: req.user!.id, action: 'create', table: 'Donor', recordId: donor.id, after: donor });
  res.status(201).json(donor);
});

donorsRouter.patch('/:id', canWrite, async (req, res) => {
  const id = idParam(req);
  const body = donorBody.partial().parse(req.body);
  const before = await prisma.donor.findUniqueOrThrow({ where: { id } });
  validateMonthly({
    type: body.type ?? before.type,
    monthlyAmountCents: body.monthlyAmountCents !== undefined ? body.monthlyAmountCents : before.monthlyAmountCents,
    startMonth: body.startMonth !== undefined ? body.startMonth : before.startMonth,
  });
  const donor = await prisma.donor.update({ where: { id }, data: toData(body) as Prisma.DonorUncheckedUpdateInput });
  if (donor.type === 'MONTHLY' && donor.monthlyAmountCents && donor.monthlyAmountCents !== before.monthlyAmountCents) {
    await repriceFutureDues(prisma, id, donor.monthlyAmountCents);
  }
  await syncDonorDues(prisma, id);
  await audit(prisma, { userId: req.user!.id, action: 'update', table: 'Donor', recordId: id, before, after: donor });
  res.json(donor);
});
