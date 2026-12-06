import { Router } from 'express';
import { z } from 'zod';
import { prisma, type Prisma } from '../db.js';
import { audit } from '../lib/audit.js';
import { canWrite } from '../lib/auth.js';
import { HttpError, idParam } from '../lib/http.js';
import { allocatePayment, assertOpen, releasePayment } from '../lib/ledger.js';
import { ymOf } from '../lib/money.js';

export const transactionsRouter = Router();

const body = z.object({
  kind: z.enum(['INCOME', 'EXPENSE']),
  amountCents: z.number().int().positive().max(100_000_000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  categoryId: z.number().int().positive(),
  fundId: z.number().int().positive().nullish(),
  donorId: z.number().int().positive().nullish(),
  method: z.enum(['CASH', 'BANK', 'CARD', 'OTHER']).default('CASH'),
  note: z.string().trim().max(500).nullish(),
  /** Count this payment toward the donor's monthly dues. Defaults to yes for monthly donors. */
  applyToDues: z.boolean().optional(),
});

const include = {
  category: { select: { id: true, name: true } },
  fund: { select: { id: true, name: true } },
  donor: { select: { id: true, name: true, type: true } },
  createdBy: { select: { id: true, name: true } },
  allocations: { select: { cents: true, due: { select: { year: true, month: true } } } },
} satisfies Prisma.TransactionInclude;

async function validateRefs(db: Prisma.TransactionClient, d: { kind: string; categoryId: number; donorId?: number | null; fundId?: number | null }) {
  const cat = await db.category.findUnique({ where: { id: d.categoryId } });
  if (!cat || cat.kind !== d.kind) throw new HttpError(400, 'Category does not match income/expense');
  if (d.kind === 'EXPENSE' && d.donorId) throw new HttpError(400, 'Expenses cannot have a donor');
  const donor = d.donorId ? await db.donor.findUnique({ where: { id: d.donorId } }) : null;
  if (d.donorId && !donor) throw new HttpError(400, 'Donor not found');
  if (d.fundId && !(await db.fund.findUnique({ where: { id: d.fundId } }))) throw new HttpError(400, 'Fund not found');
  return donor;
}

transactionsRouter.get('/', async (req, res) => {
  const q = z
    .object({
      year: z.coerce.number().int().optional(),
      month: z.coerce.number().int().min(1).max(12).optional(),
      kind: z.enum(['INCOME', 'EXPENSE']).optional(),
      categoryId: z.coerce.number().int().optional(),
      fundId: z.coerce.number().int().optional(),
      donorId: z.coerce.number().int().optional(),
      search: z.string().trim().optional(),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(200).default(50),
    })
    .parse(req.query);
  const where: Prisma.TransactionWhereInput = {
    ...(q.year ? { month: { year: q.year, ...(q.month ? { month: q.month } : {}) } } : {}),
    ...(q.kind ? { kind: q.kind } : {}),
    ...(q.categoryId ? { categoryId: q.categoryId } : {}),
    ...(q.fundId ? { fundId: q.fundId } : {}),
    ...(q.donorId ? { donorId: q.donorId } : {}),
    ...(q.search
      ? { OR: [{ note: { contains: q.search, mode: 'insensitive' } }, { donor: { name: { contains: q.search, mode: 'insensitive' } } }] }
      : {}),
  };
  const [items, total, sums] = await Promise.all([
    prisma.transaction.findMany({
      where, include, orderBy: [{ date: 'desc' }, { id: 'desc' }],
      skip: (q.page - 1) * q.pageSize, take: q.pageSize,
    }),
    prisma.transaction.count({ where }),
    prisma.transaction.groupBy({ by: ['kind'], where, _sum: { amountCents: true } }),
  ]);
  const sum = (k: string) => sums.find((s) => s.kind === k)?._sum.amountCents ?? 0;
  res.json({ items, total, page: q.page, pageSize: q.pageSize, inCents: sum('INCOME'), outCents: sum('EXPENSE') });
});

transactionsRouter.get('/:id', async (req, res) => {
  res.json(await prisma.transaction.findUniqueOrThrow({ where: { id: idParam(req) }, include }));
});

transactionsRouter.post('/', canWrite, async (req, res) => {
  const d = body.parse(req.body);
  const date = new Date(`${d.date}T00:00:00Z`);
  const { year, month } = ymOf(date);
  const tx = await prisma.$transaction(async (db) => {
    const m = await assertOpen(db, year, month);
    const donor = await validateRefs(db, d);
    const { applyToDues, ...data } = d;
    const created = await db.transaction.create({
      data: { ...data, date, monthId: m.id, createdById: req.user!.id },
    });
    const apply = applyToDues ?? (donor?.type === 'MONTHLY' && d.kind === 'INCOME');
    if (apply && donor?.type === 'MONTHLY') await allocatePayment(db, created.id, donor.id, created.amountCents);
    const full = await db.transaction.findUniqueOrThrow({ where: { id: created.id }, include });
    await audit(db, { userId: req.user!.id, action: 'create', table: 'Transaction', recordId: created.id, after: full });
    return full;
  });
  res.status(201).json(tx);
});

transactionsRouter.patch('/:id', canWrite, async (req, res) => {
  const id = idParam(req);
  const patch = body.partial().parse(req.body);
  const tx = await prisma.$transaction(async (db) => {
    const before = await db.transaction.findUniqueOrThrow({ where: { id }, include });
    const old = ymOf(before.date);
    await assertOpen(db, old.year, old.month);
    const merged = {
      kind: patch.kind ?? before.kind,
      categoryId: patch.categoryId ?? before.categoryId,
      donorId: patch.donorId !== undefined ? patch.donorId : before.donorId,
      fundId: patch.fundId !== undefined ? patch.fundId : before.fundId,
    };
    const donor = await validateRefs(db, merged);
    const date = patch.date ? new Date(`${patch.date}T00:00:00Z`) : before.date;
    const ym = ymOf(date);
    const m = await assertOpen(db, ym.year, ym.month);
    const hadAllocations = before.allocations.length > 0;
    await releasePayment(db, id);
    const { applyToDues, date: _d, ...data } = patch;
    const updated = await db.transaction.update({ where: { id }, data: { ...data, date, monthId: m.id } });
    const apply = applyToDues ?? hadAllocations;
    if (apply && donor?.type === 'MONTHLY' && updated.kind === 'INCOME') {
      await allocatePayment(db, id, donor.id, updated.amountCents);
    }
    const full = await db.transaction.findUniqueOrThrow({ where: { id }, include });
    await audit(db, { userId: req.user!.id, action: 'update', table: 'Transaction', recordId: id, before, after: full });
    return full;
  });
  res.json(tx);
});

transactionsRouter.delete('/:id', canWrite, async (req, res) => {
  const id = idParam(req);
  await prisma.$transaction(async (db) => {
    const before = await db.transaction.findUniqueOrThrow({ where: { id }, include });
    const ym = ymOf(before.date);
    await assertOpen(db, ym.year, ym.month);
    await releasePayment(db, id);
    await db.transaction.delete({ where: { id } });
    await audit(db, { userId: req.user!.id, action: 'delete', table: 'Transaction', recordId: id, before });
  });
  res.json({ ok: true });
});
