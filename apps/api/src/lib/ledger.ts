/**
 * Core bookkeeping rules: months, opening/closing balances and monthly donor dues.
 *
 * - A Month row exists for every month that has (or had) entries, plus the current month.
 * - Opening balance of a month = closing balance of the latest earlier month
 *   (stored if that month is closed, otherwise computed live).
 *   The very first month's opening is set by an admin.
 * - Months are closed in order. A closed month is locked: no entry can be added, changed or removed.
 * - Monthly donors get one MonthlyDue per month from their start month. A payment is spread over
 *   the oldest unpaid dues first, then pays in advance for future months.
 */
import { prisma, Prisma, type Month } from '../db.js';
import { HttpError } from './http.js';
import { monthsBetween, ymOf } from './money.js';

type Db = Prisma.TransactionClient | typeof prisma;

export const MAX_ADVANCE_MONTHS = 24;

export function currentYm(now = new Date()) {
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

const before = (y: number, m: number): Prisma.MonthWhereInput => ({
  OR: [{ year: { lt: y } }, { year: y, month: { lt: m } }],
});

/** Find or create the month. New months start OPEN. */
export async function ensureMonth(db: Db, year: number, month: number): Promise<Month> {
  if (month < 1 || month > 12) throw new HttpError(400, 'Invalid month');
  const found = await db.month.findUnique({ where: { year_month: { year, month } } });
  if (found) return found;
  return db.month.upsert({
    where: { year_month: { year, month } },
    update: {},
    create: { year, month },
  });
}

export async function assertOpen(db: Db, year: number, month: number) {
  const m = await ensureMonth(db, year, month);
  if (m.status === 'CLOSED') {
    throw new HttpError(409, `${year}-${String(month).padStart(2, '0')} is closed. Ask an admin to reopen it.`);
  }
  return m;
}

async function totals(db: Db, monthId: number) {
  const rows = await db.transaction.groupBy({ by: ['kind'], where: { monthId }, _sum: { amountCents: true } });
  const sum = (k: 'INCOME' | 'EXPENSE') => rows.find((r) => r.kind === k)?._sum.amountCents ?? 0;
  return { inCents: sum('INCOME'), outCents: sum('EXPENSE') };
}

/** Opening, income, expense and closing for a month (stored values when closed, live otherwise). */
export async function monthBalance(db: Db, m: Month): Promise<{
  openingCents: number; inCents: number; outCents: number; closingCents: number;
}> {
  if (m.status === 'CLOSED' && m.closingCents !== null) {
    return { openingCents: m.openingCents, inCents: m.totalInCents, outCents: m.totalOutCents, closingCents: m.closingCents };
  }
  const prev = await db.month.findFirst({ where: before(m.year, m.month), orderBy: [{ year: 'desc' }, { month: 'desc' }] });
  const openingCents = prev ? (await monthBalance(db, prev)).closingCents : m.openingCents;
  const { inCents, outCents } = await totals(db, m.id);
  return { openingCents, inCents, outCents, closingCents: openingCents + inCents - outCents };
}

export async function isFirstMonth(db: Db, m: Month) {
  return (await db.month.count({ where: before(m.year, m.month) })) === 0;
}

export async function closeMonth(
  year: number, month: number, userId: number, opts: { cashCountedCents?: number | null; note?: string | null },
) {
  return prisma.$transaction(async (db) => {
    const m = await ensureMonth(db, year, month);
    if (m.status === 'CLOSED') throw new HttpError(409, 'Month is already closed');
    const openEarlier = await db.month.findFirst({ where: { ...before(year, month), status: 'OPEN' } });
    if (openEarlier) {
      throw new HttpError(409, `Close ${openEarlier.year}-${String(openEarlier.month).padStart(2, '0')} first`);
    }
    const b = await monthBalance(db, m);
    return db.month.update({
      where: { id: m.id },
      data: {
        status: 'CLOSED',
        openingCents: b.openingCents,
        totalInCents: b.inCents,
        totalOutCents: b.outCents,
        closingCents: b.closingCents,
        cashCountedCents: opts.cashCountedCents ?? null,
        note: opts.note ?? null,
        closedById: userId,
        closedAt: new Date(),
      },
    });
  });
}

export async function reopenMonth(year: number, month: number) {
  return prisma.$transaction(async (db) => {
    const m = await db.month.findUnique({ where: { year_month: { year, month } } });
    if (!m || m.status !== 'CLOSED') throw new HttpError(409, 'Month is not closed');
    const closedLater = await db.month.findFirst({
      where: { status: 'CLOSED', OR: [{ year: { gt: year } }, { year, month: { gt: month } }] },
    });
    if (closedLater) throw new HttpError(409, 'Reopen the later closed months first');
    const first = await isFirstMonth(db, m);
    return db.month.update({
      where: { id: m.id },
      // Keep the opening only for the first month (it was entered by hand); others are computed again.
      data: { status: 'OPEN', closingCents: null, closedAt: null, closedById: null, ...(first ? {} : { openingCents: 0 }) },
    });
  });
}

/* ----------------------------- Monthly dues ----------------------------- */

const ymKey = (y: number, m: number) => y * 12 + (m - 1);

/** Make sure a monthly donor has a due row for every month from start month up to `until`. */
export async function syncDonorDues(db: Db, donorId: number, until = currentYm()) {
  const d = await db.donor.findUnique({ where: { id: donorId } });
  if (!d || d.type !== 'MONTHLY' || !d.startMonth || !d.monthlyAmountCents) return;
  const start = ymOf(d.startMonth);
  if (ymKey(start.year, start.month) > ymKey(until.year, until.month)) return;
  if (!d.active) {
    // Inactive donors keep existing dues but get no new ones.
    return;
  }
  await db.monthlyDue.createMany({
    data: monthsBetween(start.year, start.month, until.year, until.month).map((x) => ({
      donorId, year: x.year, month: x.month, expectedCents: d.monthlyAmountCents!,
    })),
    skipDuplicates: true,
  });
}

/** Run for all active monthly donors (used before showing the unpaid list). */
export async function syncAllDues(until = currentYm()) {
  const donors = await prisma.donor.findMany({ where: { type: 'MONTHLY', active: true }, select: { id: true } });
  for (const d of donors) await syncDonorDues(prisma, d.id, until);
}

/** When a donor's monthly amount changes, update dues from this month on that have no payment yet. */
export async function repriceFutureDues(db: Db, donorId: number, cents: number) {
  const { year, month } = currentYm();
  await db.monthlyDue.updateMany({
    where: { donorId, paidCents: 0, OR: [{ year: { gt: year } }, { year, month: { gte: month } }] },
    data: { expectedCents: cents },
  });
}

function statusOf(paid: number, expected: number) {
  return paid <= 0 ? 'UNPAID' : paid >= expected ? 'PAID' : 'PARTIAL';
}

async function refreshDue(db: Db, dueId: number) {
  const due = await db.monthlyDue.findUniqueOrThrow({ where: { id: dueId } });
  const agg = await db.dueAllocation.aggregate({ where: { dueId }, _sum: { cents: true } });
  const paid = agg._sum.cents ?? 0;
  await db.monthlyDue.update({ where: { id: dueId }, data: { paidCents: paid, status: statusOf(paid, due.expectedCents) } });
}

/** Spread a payment over the donor's oldest unpaid dues, then future months (advance). */
export async function allocatePayment(db: Db, transactionId: number, donorId: number, amountCents: number) {
  await syncDonorDues(db, donorId);
  let left = amountCents;
  const open = await db.monthlyDue.findMany({
    where: { donorId, status: { not: 'PAID' } },
    orderBy: [{ year: 'asc' }, { month: 'asc' }],
  });
  const touched: number[] = [];
  for (const due of open) {
    if (left <= 0) break;
    const need = due.expectedCents - due.paidCents;
    const cents = Math.min(need, left);
    await db.dueAllocation.create({ data: { transactionId, dueId: due.id, cents } });
    touched.push(due.id);
    left -= cents;
  }
  // Advance payment for future months.
  const donor = await db.donor.findUniqueOrThrow({ where: { id: donorId } });
  if (left > 0 && donor.monthlyAmountCents) {
    const last = await db.monthlyDue.findFirst({ where: { donorId }, orderBy: [{ year: 'desc' }, { month: 'desc' }] });
    let { year, month } = last ?? currentYm();
    for (let i = 0; i < MAX_ADVANCE_MONTHS && left > 0; i++) {
      month += 1;
      if (month > 12) { month = 1; year += 1; }
      const due = await db.monthlyDue.upsert({
        where: { donorId_year_month: { donorId, year, month } },
        update: {},
        create: { donorId, year, month, expectedCents: donor.monthlyAmountCents },
      });
      const cents = Math.min(due.expectedCents - due.paidCents, left);
      if (cents <= 0) continue;
      await db.dueAllocation.create({ data: { transactionId, dueId: due.id, cents } });
      touched.push(due.id);
      left -= cents;
    }
  }
  for (const id of touched) await refreshDue(db, id);
}

/** Undo a payment's allocations (before editing or deleting it). */
export async function releasePayment(db: Db, transactionId: number) {
  const allocs = await db.dueAllocation.findMany({ where: { transactionId } });
  await db.dueAllocation.deleteMany({ where: { transactionId } });
  for (const id of new Set(allocs.map((a) => a.dueId))) await refreshDue(db, id);
}
