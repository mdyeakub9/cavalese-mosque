import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { currentYm, syncAllDues } from '../lib/ledger.js';

export const duesRouter = Router();

/**
 * "Baki" list: monthly donors who still owe for the given month or earlier.
 * One row per donor with the months they owe and the total.
 */
duesRouter.get('/unpaid', async (req, res) => {
  const now = currentYm();
  const q = z
    .object({
      year: z.coerce.number().int().default(now.year),
      month: z.coerce.number().int().min(1).max(12).default(now.month),
      groupId: z.coerce.number().int().optional(),
    })
    .parse(req.query);
  await syncAllDues();
  const dues = await prisma.monthlyDue.findMany({
    where: {
      status: { not: 'PAID' },
      OR: [{ year: { lt: q.year } }, { year: q.year, month: { lte: q.month } }],
      donor: { active: true, ...(q.groupId ? { groupId: q.groupId } : {}) },
    },
    include: { donor: { include: { group: { select: { id: true, name: true } } } } },
    orderBy: [{ year: 'asc' }, { month: 'asc' }],
  });
  const byDonor = new Map<number, {
    donor: { id: number; name: string; phone: string | null; monthlyAmountCents: number | null; group: { id: number; name: string } | null };
    months: { year: number; month: number; dueCents: number; status: string }[];
    totalDueCents: number;
    owesSelectedMonth: boolean;
  }>();
  for (const d of dues) {
    const row = byDonor.get(d.donorId) ?? {
      donor: { id: d.donor.id, name: d.donor.name, phone: d.donor.phone, monthlyAmountCents: d.donor.monthlyAmountCents, group: d.donor.group },
      months: [], totalDueCents: 0, owesSelectedMonth: false,
    };
    const dueCents = d.expectedCents - d.paidCents;
    row.months.push({ year: d.year, month: d.month, dueCents, status: d.status });
    row.totalDueCents += dueCents;
    if (d.year === q.year && d.month === q.month) row.owesSelectedMonth = true;
    byDonor.set(d.donorId, row);
  }
  const rows = [...byDonor.values()].sort((a, b) => b.months.length - a.months.length || a.donor.name.localeCompare(b.donor.name));
  res.json({
    year: q.year, month: q.month,
    donors: rows,
    totalDueCents: rows.reduce((s, r) => s + r.totalDueCents, 0),
  });
});
