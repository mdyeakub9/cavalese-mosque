import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { CalendarCheck, ChevronRight, Lock, LockOpen } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { MobileMenuButton } from '../components/Layout';
import { Badge, Button, Card, ErrorBox, Field, Input, PageHeader, Spinner } from '../components/ui';
import { api, ApiError, type MonthRow, type MonthSummary } from '../lib/api';
import { useAuth } from '../lib/auth';
import { longDate, money, monthName, parseCents } from '../lib/format';
import { MONEY_KEYS } from '../lib/queries';

export function MonthsPage() {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['months'], queryFn: () => api.get<MonthRow[]>('/months') });
  return (
    <div>
      <PageHeader title={t('months.title')} actions={<MobileMenuButton />} />
      <div className="px-4 md:px-0">
        {q.isLoading ? <Spinner /> : q.error ? <ErrorBox error={q.error} /> : (
          <Card className="divide-y divide-line/70 overflow-hidden">
            {q.data!.map((m) => (
              <Link key={m.id} to={`/months/${m.year}/${m.month}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-black/[0.02]">
                <span className={clsx('flex size-10 items-center justify-center rounded-2xl', m.status === 'CLOSED' ? 'bg-brand-50 text-brand-700' : 'bg-gold-100 text-gold-700')}>
                  {m.status === 'CLOSED' ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold capitalize">{monthName(m.year, m.month)}</p>
                  <p className="tabular text-[13px] text-muted">
                    <span className="text-income">+{money(m.inCents).replace('−', '')}</span> · <span className="text-expense">−{money(m.outCents).replace('−', '')}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular font-semibold">{money(m.closingCents)}</p>
                  <Badge tone={m.status === 'CLOSED' ? 'green' : 'gold'}>{t(`status.${m.status}`)}</Badge>
                </div>
                <ChevronRight className="size-4 text-muted" />
              </Link>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}

export function MonthDetailPage() {
  const { year, month } = useParams();
  const { t } = useTranslation();
  const { canWrite, isAdmin } = useAuth();
  const qc = useQueryClient();
  const y = Number(year);
  const m = Number(month);
  const q = useQuery({ queryKey: ['month', y, m], queryFn: () => api.get<MonthSummary>(`/months/${y}/${m}`) });
  const [cash, setCash] = useState('');
  const [note, setNote] = useState('');
  const [opening, setOpening] = useState('');
  const [error, setError] = useState('');

  const refresh = () => MONEY_KEYS.forEach((k) => qc.invalidateQueries({ queryKey: k }));
  const onErr = (e: unknown) => setError(e instanceof ApiError ? e.message : String(e));
  const close = useMutation({
    mutationFn: () => api.post(`/months/${y}/${m}/close`, { cashCountedCents: cash ? parseCents(cash) ?? 0 : null, note: note || null }),
    onSuccess: refresh, onError: onErr,
  });
  const reopen = useMutation({
    mutationFn: (reason: string) => api.post(`/months/${y}/${m}/reopen`, { reason }),
    onSuccess: refresh, onError: onErr,
  });
  const setOpen = useMutation({
    mutationFn: () => api.patch(`/months/${y}/${m}/opening`, { openingCents: Math.round(Number(opening.replace(',', '.')) * 100) }),
    onSuccess: () => { setOpening(''); refresh(); }, onError: onErr,
  });

  if (q.isLoading) return <Spinner className="py-40" />;
  if (q.error || !q.data) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  const s = q.data;
  const closed = s.status === 'CLOSED';
  const income = s.byCategory.filter((c) => c.kind === 'INCOME');
  const expense = s.byCategory.filter((c) => c.kind === 'EXPENSE');

  return (
    <div>
      <PageHeader back title={<span className="capitalize">{monthName(y, m)}</span>} actions={<Badge tone={closed ? 'green' : 'gold'}>{closed ? <Lock className="size-3" /> : <LockOpen className="size-3" />}{t(`status.${s.status}`)}</Badge>} />
      <div className="space-y-4 px-4 md:px-0">
        {/* Statement */}
        <Card className="p-5">
          <Line label={t('months.opening')} value={money(s.openingCents)} />
          <Line label={t('months.income')} value={`+${money(s.inCents)}`} tone="income" />
          <Line label={t('months.expense')} value={`−${money(s.outCents)}`} tone="expense" />
          <div className="my-3 border-t border-dashed border-line" />
          <div className="flex items-baseline justify-between">
            <span className="font-semibold">{t('months.closing')}</span>
            <span className="tabular text-2xl font-bold">{money(s.closingCents)}</span>
          </div>
          {closed && s.closedAt && (
            <p className="mt-3 text-xs text-muted">{t('months.closedBy', { name: s.closedBy ?? '—', date: longDate(s.closedAt) })}</p>
          )}
          {closed && s.cashCountedCents !== null && (
            <p className="mt-1 text-xs text-muted">{t('months.cashCounted')}: <span className="tabular font-medium text-ink">{money(s.cashCountedCents)}</span></p>
          )}
          {s.note && <p className="mt-2 rounded-xl bg-black/[0.03] px-3 py-2 text-sm">{s.note}</p>}
        </Card>

        {s.isFirstMonth && !closed && isAdmin && (
          <Card className="p-5">
            <h2 className="font-semibold">{t('months.setOpening')}</h2>
            <p className="mt-1 text-sm text-muted">{t('months.openingHelp')}</p>
            <div className="mt-3 flex gap-2">
              <Input inputMode="decimal" placeholder="0,00" value={opening} onChange={(e) => setOpening(e.target.value)} />
              <Button onClick={() => setOpen.mutate()} disabled={!opening} loading={setOpen.isPending}>{t('common.save')}</Button>
            </div>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <Breakdown title={t('kind.INCOME')} rows={income} total={s.inCents} tone="income" />
          <Breakdown title={t('kind.EXPENSE')} rows={expense} total={s.outCents} tone="expense" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-xs font-medium text-muted">{t('months.cashVsBank')}</p>
            <p className="tabular mt-1 text-sm"><span className="text-muted">{t('method.CASH')}</span> <b>{money(s.netByMethod.CASH, { sign: true })}</b></p>
            <p className="tabular text-sm"><span className="text-muted">{t('method.BANK')}</span> <b>{money(s.netByMethod.BANK + s.netByMethod.CARD + s.netByMethod.OTHER, { sign: true })}</b></p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-muted">{t('months.duesSummary')}</p>
            <p className="tabular mt-1 text-sm"><b>{money(s.dues.paidCents)}</b> <span className="text-muted">/ {money(s.dues.expectedCents)}</span></p>
            <p className="text-sm text-muted">{s.dues.paid} {t('status.PAID').toLowerCase()} · {s.dues.unpaid + s.dues.partial} {t('status.UNPAID').toLowerCase()}</p>
          </Card>
        </div>

        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-expense">{error}</p>}

        {!closed && canWrite && (
          <Card className="space-y-3 p-5">
            <h2 className="flex items-center gap-2 font-semibold"><CalendarCheck className="size-5 text-brand-700" />{t('months.close')}</h2>
            <Field label={t('months.cashCounted')} hint={t('common.optional')}>
              <Input inputMode="decimal" value={cash} onChange={(e) => setCash(e.target.value)} placeholder="0,00" />
            </Field>
            {cash && parseCents(cash) !== null && (
              <p className="text-sm text-muted">
                {t('months.difference')}: <b className="tabular text-ink">{money((parseCents(cash) ?? 0) - s.closingCents, { sign: true })}</b>
              </p>
            )}
            <Field label={t('months.note')} hint={t('common.optional')}>
              <Input value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <Button size="lg" className="w-full" loading={close.isPending} icon={<Lock className="size-4" />} onClick={() => confirm(t('months.closeConfirm')) && close.mutate()}>
              {t('months.close')}
            </Button>
          </Card>
        )}
        {closed && isAdmin && (
          <Button variant="ghost" className="w-full" loading={reopen.isPending} icon={<LockOpen className="size-4" />} onClick={() => {
            const r = prompt(t('months.reopenReason'));
            if (r && r.trim().length >= 3) reopen.mutate(r.trim());
          }}>
            {t('months.reopen')}
          </Button>
        )}
      </div>
    </div>
  );
}

function Line({ label, value, tone }: { label: string; value: string; tone?: 'income' | 'expense' }) {
  return (
    <div className="flex items-baseline justify-between py-1.5">
      <span className="text-muted">{label}</span>
      <span className={clsx('tabular font-semibold', tone === 'income' && 'text-income', tone === 'expense' && 'text-expense')}>{value}</span>
    </div>
  );
}

function Breakdown({ title, rows, total, tone }: { title: string; rows: MonthSummary['byCategory']; total: number; tone: 'income' | 'expense' }) {
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold">{title}</h3>
        <span className={clsx('tabular text-sm font-semibold', tone === 'income' ? 'text-income' : 'text-expense')}>{money(total)}</span>
      </div>
      <div className="mt-3 space-y-3">
        {rows.length === 0 && <p className="text-sm text-muted">—</p>}
        {rows.map((r) => (
          <div key={r.categoryId}>
            <div className="flex justify-between text-sm">
              <span>{r.name} <span className="text-muted">· {r.count}</span></span>
              <span className="tabular font-medium">{money(r.cents)}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/5">
              <div className={clsx('h-full rounded-full', tone === 'income' ? 'bg-brand-500' : 'bg-gold-500')} style={{ width: `${total ? (r.cents / total) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
