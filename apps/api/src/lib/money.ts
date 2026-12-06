/** Accepts euros as number/string ("20.5", "20,50") or integer cents and returns cents. */
export function toCents(euros: number | string): number {
  const n = typeof euros === 'string' ? Number(euros.replace(',', '.')) : euros;
  if (!Number.isFinite(n)) throw new Error('Invalid amount');
  return Math.round(n * 100);
}

/** First day of a month in UTC. */
export const monthStart = (year: number, month: number) => new Date(Date.UTC(year, month - 1, 1));

export function ymOf(date: Date) {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

/** Months from (y1,m1) to (y2,m2) inclusive. */
export function monthsBetween(y1: number, m1: number, y2: number, m2: number) {
  const out: { year: number; month: number }[] = [];
  let y = y1;
  let m = m1;
  while (y < y2 || (y === y2 && m <= m2)) {
    out.push({ year: y, month: m });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}
