import { Router } from 'express';
import { prisma } from '../db.js';
import { currentYm, syncAllDues } from '../lib/ledger.js';
import { monthsBetween } from '../lib/money.js';
import { monthSummary } from './months.js';

export const dashboardRouter = Router();

dashboardRouter.get('/', async (_req, res) => {
  const { year, month } = currentYm();
  await syncAllDues();
  const summary = await monthSummary(year, month);

  // Last 12 months income vs expense.
  const startY = month === 12 ? year : year - 1;
  const startM = month === 12 ? 1 : month + 1;
  const range = monthsBetween(startY, startM, year, month);
  const months = await prisma.month.findMany({
    where: { OR: range.map((r) => ({ year: r.year, month: r.month })) },
    select: { id: true, year: true, month: true },
  });
  const sums = await prisma.transaction.groupBy({
    by: ['monthId', 'kind'],
    where: { monthId: { in: months.map((m) => m.id) } },
    _sum: { amountCents: true },
  });
  const chart = range.map((r) => {
    const m = months.find((x) => x.year === r.year && x.month === r.month);
    const get = (k: string) => (m ? sums.find((s) => s.monthId === m.id && s.kind === k)?._sum.amountCents ?? 0 : 0);
    return { year: r.year, month: r.month, inCents: get('INCOME'), outCents: get('EXPENSE') };
  });

  const unpaidDonors = await prisma.monthlyDue.findMany({
    where: { status: { not: 'PAID' }, donor: { active: true }, OR: [{ year: { lt: year } }, { year, month: { lte: month } }] },
    distinct: ['donorId'],
    select: { donorId: true },
  });
  const recent = await prisma.transaction.findMany({
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
    take: 6,
    include: { category: { select: { name: true } }, donor: { select: { name: true } } },
  });
  const [donorCount, monthlyDonorCount] = await Promise.all([
    prisma.donor.count({ where: { active: true } }),
    prisma.donor.count({ where: { active: true, type: 'MONTHLY' } }),
  ]);

  res.json({ summary, chart, unpaidDonorCount: unpaidDonors.length, recent, donorCount, monthlyDonorCount });
});
