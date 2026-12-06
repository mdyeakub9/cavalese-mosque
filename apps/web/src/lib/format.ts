import i18n from './i18n';

const localeOf = () => ({ bn: 'bn-BD-u-nu-latn', it: 'it-IT', en: 'en-GB' })[i18n.language as 'bn' | 'it' | 'en'] ?? 'en-GB';

// Bangla UI uses Latin digits (0-9) for money and dates: easier to read and to match receipts.

/** 2050 -> "€20.50" */
export function money(cents: number, opts: { sign?: boolean; compact?: boolean } = {}) {
  const v = cents / 100;
  const s = new Intl.NumberFormat(localeOf(), {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: opts.compact && Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(v));
  if (opts.sign) return `${cents < 0 ? '−' : '+'}${s}`;
  return cents < 0 ? `−${s}` : s;
}

/** Splits "€1,234.50" into the main part and cents for the big hero number. */
export function moneyParts(cents: number) {
  const full = money(cents);
  const m = full.match(/^(.*?)([.,]\d{2})(\s*€?)$/);
  return m ? { main: m[1], fraction: m[2] + m[3] } : { main: full, fraction: '' };
}

export const monthName = (year: number, month: number, style: 'long' | 'short' = 'long') =>
  new Intl.DateTimeFormat(localeOf(), { month: style, year: style === 'long' ? 'numeric' : undefined }).format(new Date(year, month - 1, 1));

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat(localeOf(), { day: 'numeric', month: 'short' }).format(new Date(iso.slice(0, 10) + 'T12:00:00'));

export const longDate = (iso: string) =>
  new Intl.DateTimeFormat(localeOf(), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso.slice(0, 10) + 'T12:00:00'));

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const currentYm = () => {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
};

export const shiftYm = ({ year, month }: { year: number; month: number }, by: number) => {
  const idx = year * 12 + (month - 1) + by;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
};

/** "20,50" / "20.5" -> 2050, or null if not a valid amount */
export function parseCents(input: string): number | null {
  const n = Number(input.replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('');
