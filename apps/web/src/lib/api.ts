export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? res.statusText, data?.details);
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
};

export const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : '';
};

/* ---------- Types returned by the API ---------- */
export type Role = 'ADMIN' | 'TREASURER' | 'MEMBER';
export type Kind = 'INCOME' | 'EXPENSE';
export type Method = 'CASH' | 'BANK' | 'CARD' | 'OTHER';

export type User = { id: number; name: string; email: string | null; phone: string | null; role: Role; donorId: number | null; active?: boolean };
export type Category = { id: number; name: string; kind: Kind; active: boolean };
export type Fund = { id: number; name: string; active: boolean };
export type Group = { id: number; name: string; description: string | null; donorCount: number };

export type Donor = {
  id: number; name: string; phone: string | null; email: string | null;
  groupId: number | null; group: { id: number; name: string } | null;
  type: 'MONTHLY' | 'ONE_TIME'; monthlyAmountCents: number | null; startMonth: string | null;
  active: boolean; note: string | null; unpaidMonths: number; unpaidCents: number;
};

export type Transaction = {
  id: number; kind: Kind; amountCents: number; date: string; method: Method; note: string | null;
  categoryId: number; fundId: number | null; donorId: number | null;
  category: { id: number; name: string }; fund: { id: number; name: string } | null;
  donor: { id: number; name: string; type: string } | null;
  createdBy: { id: number; name: string }; createdAt: string;
  allocations: { cents: number; due: { year: number; month: number } }[];
};

export type Due = { id: number; year: number; month: number; expectedCents: number; paidCents: number; status: 'UNPAID' | 'PARTIAL' | 'PAID' };

export type DonorDetail = Omit<Donor, 'unpaidMonths' | 'unpaidCents'> & {
  transactions: (Transaction & { category: { name: string } })[];
  dues: Due[];
  totalGivenCents: number;
};

export type MonthSummary = {
  id: number; year: number; month: number; status: 'OPEN' | 'CLOSED'; isFirstMonth: boolean;
  openingCents: number; inCents: number; outCents: number; closingCents: number;
  cashCountedCents: number | null; note: string | null; closedAt: string | null; closedBy: string | null;
  byCategory: { categoryId: number; name: string; kind: Kind; cents: number; count: number }[];
  netByMethod: Record<Method, number>;
  dues: { paid: number; partial: number; unpaid: number; expectedCents: number; paidCents: number };
};

export type MonthRow = { id: number; year: number; month: number; status: 'OPEN' | 'CLOSED'; openingCents: number; inCents: number; outCents: number; closingCents: number };

export type Dashboard = {
  summary: MonthSummary;
  chart: { year: number; month: number; inCents: number; outCents: number }[];
  unpaidDonorCount: number;
  donorCount: number;
  monthlyDonorCount: number;
  recent: (Transaction & { category: { name: string }; donor: { name: string } | null })[];
};

export type UnpaidList = {
  year: number; month: number; totalDueCents: number;
  donors: {
    donor: { id: number; name: string; phone: string | null; monthlyAmountCents: number | null; group: { id: number; name: string } | null };
    months: { year: number; month: number; dueCents: number; status: string }[];
    totalDueCents: number; owesSelectedMonth: boolean;
  }[];
};

export type Settings = { id: number; mosqueName: string; currency: string; data: Record<string, unknown> };
