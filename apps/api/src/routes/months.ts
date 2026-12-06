import { Router, type Request } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { audit } from '../lib/audit.js';
import { adminOnly, canWrite } from '../lib/auth.js';
import { HttpError } from '../lib/http.js';
import { closeMonth, currentYm, ensureMonth, isFirstMonth, monthBalance, reopenMonth, syncAllDues } from '../lib/ledger.js';

export const monthsRouter = Router();

function ymParams(req: Request) {
  const year = Number(req.params.year);
  const month = Number(req.params.month);
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new HttpError(400, 'Invalid month');
  }
  return { year, month };
}

/** Full summary of one month, used by the dashboard and the closing screen. */
export async function monthSummary(year: number, month: number) {
  const m = await ensureMonth(prisma, year, month);
  const bal = await monthBalance(prisma, m);
  const [byCategory, byMethod, dues, closedBy, first] = await Promise.all([
    prisma.transaction.groupBy({ by: ['categoryId', 'kind'], where: { monthId: m.id }, _sum: { amountCents: true }, _count: true }),
    prisma.transaction.groupBy({ by: ['method', 'kind'], where: { monthId: m.id }, _sum: { amountCents: true } }),
    prisma.monthlyDue.groupBy({ by: ['status'], where: { year, month }, _count: true, _sum: { expectedCents: true, paidCents: true } }),
    m.closedById ? prisma.user.findUnique({ where: { id: m.closedById }, select: { name: true } }) : null,
    isFirstMonth(prisma, m),
  ]);
  const cats = await prisma.category.findMany({ where: { id: { in: byCategory.map((c) => c.categoryId) } } });
  const catName = new Map(cats.map((c) => [c.id, c.name]));
  const methodNet = (method: string) =>
    byMethod.filter((r) => r.method === method).reduce((s, r) => s + (r.kind === 'INCOME' ? 1 : -1) * (r._sum.amountCents ?? 0), 0);
  const dueCount = (s: string) => dues.find((d) => d.status === s)?._count ?? 0;
  const expected = dues.reduce((s, d) => s + (d._sum.expectedCents ?? 0), 0);
  const paid = dues.reduce((s, d) => s + (d._sum.paidCents ?? 0), 0);
  return {
    id: m.id, year, month, status: m.status, isFirstMonth: first,
    ...bal,
    cashCountedCents: m.cashCountedCents, note: m.note,
    closedAt: m.closedAt, closedBy: closedBy?.name ?? null,
    byCategory: byCategory
      .map((c) => ({ categoryId: c.categoryId, name: catName.get(c.categoryId) ?? '?', kind: c.kind, cents: c._sum.amountCents ?? 0, count: c._count }))
      .sort((a, b) => b.cents - a.cents),
    netByMethod: { CASH: methodNet('CASH'), BANK: methodNet('BANK'), CARD: methodNet('CARD'), OTHER: methodNet('OTHER') },
    dues: { paid: dueCount('PAID'), partial: dueCount('PARTIAL'), unpaid: dueCount('UNPAID'), expectedCents: expected, paidCents: paid },
  };
}

monthsRouter.get('/', async (_req, res) => {
  const { year, month } = currentYm();
  await ensureMonth(prisma, year, month);
  const months = await prisma.month.findMany({ orderBy: [{ year: 'desc' }, { month: 'desc' }] });
  const out = [];
  for (const m of months) out.push({ id: m.id, year: m.year, month: m.month, status: m.status, ...(await monthBalance(prisma, m)) });
  res.json(out);
});

monthsRouter.get('/:year/:month', async (req, res) => {
  const { year, month } = ymParams(req);
  await syncAllDues();
  res.json(await monthSummary(year, month));
});

monthsRouter.post('/:year/:month/close', canWrite, async (req, res) => {
  const { year, month } = ymParams(req);
  const opts = z
    .object({ cashCountedCents: z.number().int().nullish(), note: z.string().trim().max(1000).nullish() })
    .parse(req.body ?? {});
  const m = await closeMonth(year, month, req.user!.id, opts);
  await audit(prisma, { userId: req.user!.id, action: 'close', table: 'Month', recordId: m.id, after: m });
  res.json(await monthSummary(year, month));
});

monthsRouter.post('/:year/:month/reopen', adminOnly, async (req, res) => {
  const { year, month } = ymParams(req);
  const { reason } = z.object({ reason: z.string().trim().min(3) }).parse(req.body);
  const before = await prisma.month.findUnique({ where: { year_month: { year, month } } });
  const m = await reopenMonth(year, month);
  await audit(prisma, { userId: req.user!.id, action: 'reopen', table: 'Month', recordId: m.id, before, after: { ...m, reason } });
  res.json(await monthSummary(year, month));
});

/** Starting balance, only for the very first month (when moving from the old paper/Excel books). */
monthsRouter.patch('/:year/:month/opening', adminOnly, async (req, res) => {
  const { year, month } = ymParams(req);
  const { openingCents } = z.object({ openingCents: z.number().int() }).parse(req.body);
  const m = await ensureMonth(prisma, year, month);
  if (m.status === 'CLOSED') throw new HttpError(409, 'Month is closed');
  if (!(await isFirstMonth(prisma, m))) throw new HttpError(409, 'Only the first month has a manual opening balance');
  const after = await prisma.month.update({ where: { id: m.id }, data: { openingCents } });
  await audit(prisma, { userId: req.user!.id, action: 'update', table: 'Month', recordId: m.id, before: m, after });
  res.json(await monthSummary(year, month));
});
