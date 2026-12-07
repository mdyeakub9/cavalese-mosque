import { useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Banknote, ChevronRight, HandCoins, Landmark, ReceiptText, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { MobileMenuButton, useEntrySheet } from '../components/Layout';
import { EntryRow } from '../components/EntryRow';
import { Card, EmptyState, ErrorBox, Spinner } from '../components/ui';
import { api, type Dashboard } from '../lib/api';
import { useAuth } from '../lib/auth';
import { money, moneyParts, monthName } from '../lib/format';
import { Pattern } from './Login';

export function HomePage() {
  const { t } = useTranslation();
  const { user, canWrite } = useAuth();
  const openEntry = useEntrySheet();
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/dashboard') });

  if (q.isLoading) return <Spinner className="py-40" />;
  if (q.error || !q.data) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  const { summary: s, chart, unpaidDonorCount, recent, monthlyDonorCount, donorCount } = q.data;
  const bal = moneyParts(s.closingCents);
  const net = s.inCents - s.outCents;
  const total = s.inCents + s.outCents;
  const duesPct = s.dues.expectedCents ? Math.min(100, Math.round((s.dues.paidCents / s.dues.expectedCents) * 100)) : 0;

  return (
    <div className="space-y-4 px-4 md:px-0">
      <header className="flex items-center justify-between px-1 pt-6 md:pt-8">
        <div className="min-w-0">
          <p className="text-sm text-muted">{monthName(s.year, s.month)}</p>
          <h1 className="truncate text-2xl font-bold tracking-tight">{t('home.greeting', { name: user?.name.split(' ')[0] })}</h1>
        </div>
        <MobileMenuButton />
      </header>

      {/* Balance hero */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 p-6 text-white shadow-[var(--shadow-float)]">
        <Pattern />
        <div className="relative">
          <p className="text-sm font-medium text-white/70">{t('home.balance')}</p>
          <p className="tabular mt-1 text-[44px] font-bold leading-none tracking-tight">
            {bal.main}<span className="text-2xl text-white/60">{bal.fraction}</span>
          </p>
          <p className="mt-2 text-sm text-white/60">
            {t('home.opening')}: <span className="tabular font-medium text-white/80">{money(s.openingCents)}</span>
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3 backdrop-blur">
              <p className="flex items-center gap-1.5 text-xs font-medium text-white/70"><ArrowDownLeft className="size-3.5" /> {t('home.income')}</p>
              <p className="tabular mt-1 text-lg font-bold">{money(s.inCents)}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 backdrop-blur">
              <p className="flex items-center gap-1.5 text-xs font-medium text-white/70"><ArrowUpRight className="size-3.5" /> {t('home.expense')}</p>
              <p className="tabular mt-1 text-lg font-bold">{money(s.outCents)}</p>
            </div>
          </div>

          {total > 0 && (
            <div className="mt-4">
              <div className="flex h-2 overflow-hidden rounded-full bg-white/10">
                <div className="bg-gold-300" style={{ width: `${(s.inCents / total) * 100}%` }} />
                <div className="bg-white/40" style={{ width: `${(s.outCents / total) * 100}%` }} />
              </div>
              <p className="mt-2 text-xs text-white/70">
                {t('home.net')}: <span className={`tabular font-semibold ${net >= 0 ? 'text-gold-300' : 'text-red-200'}`}>{money(net, { sign: true })}</span>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Unpaid banner */}
      <Link to="/unpaid" className="block">
        <Card className="flex items-center gap-3 p-4 transition hover:ring-gold-300">
          <span className={`flex size-11 items-center justify-center rounded-2xl ${unpaidDonorCount ? 'bg-gold-100 text-gold-700' : 'bg-brand-50 text-brand-700'}`}>
            <HandCoins className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{unpaidDonorCount ? t('home.unpaidCard', { count: unpaidDonorCount }) : t('home.unpaidCardNone')}</p>
            {s.dues.expectedCents > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/5">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${duesPct}%` }} />
                </div>
                <span className="tabular text-xs font-medium text-muted">{duesPct}%</span>
              </div>
            )}
          </div>
          <ChevronRight className="size-5 text-muted" />
        </Card>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <MiniStat icon={<Banknote className="size-4" />} label={t('home.cash')} value={money(s.netByMethod.CASH, { sign: true })} />
        <MiniStat icon={<Landmark className="size-4" />} label={t('home.bank')} value={money(s.netByMethod.BANK + s.netByMethod.CARD, { sign: true })} />
        <Link to="/donors"><MiniStat icon={<Users className="size-4" />} label={t('home.donors')} value={String(donorCount)} /></Link>
        <Link to="/donors"><MiniStat icon={<HandCoins className="size-4" />} label={t('home.monthlyDonors')} value={String(monthlyDonorCount)} /></Link>
      </div>

      {/* 12 month chart */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{t('home.chartTitle')}</h2>
          <div className="flex gap-3 text-xs text-muted">
            <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-brand-500" />{t('home.income')}</span>
            <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-gold-300" />{t('home.expense')}</span>
          </div>
        </div>
        <div className="mt-4 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart.map((c) => ({ ...c, label: monthName(c.year, c.month, 'short'), in: c.inCents / 100, out: c.outCents / 100 }))} barGap={2}>
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#66746c' }} interval={0} tickFormatter={(v: string) => v.slice(0, 3)} />
              <Tooltip
                cursor={{ fill: 'rgba(15,81,50,0.05)' }}
                contentStyle={{ borderRadius: 14, border: '1px solid #e6e9e3', boxShadow: '0 8px 24px rgba(0,0,0,.08)', fontSize: 13 }}
                formatter={(v) => money(Math.round(Number(v) * 100))}
              />
              <Bar dataKey="in" name={t('home.income')} fill="#1f805b" radius={[6, 6, 2, 2]} maxBarSize={14} />
              <Bar dataKey="out" name={t('home.expense')} fill="#f4d58d" radius={[6, 6, 2, 2]} maxBarSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Recent */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          <h2 className="font-semibold">{t('home.recent')}</h2>
          <Link to="/entries" className="text-sm font-semibold text-brand-700">{t('common.viewAll')}</Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={<ReceiptText />}
            title={t('home.noEntries')}
            action={canWrite ? <button onClick={() => openEntry()} className="text-sm font-semibold text-brand-700">+ {t('nav.add')}</button> : undefined}
          />
        ) : (
          <div className="divide-y divide-line/70 pb-1">{recent.map((tx) => <EntryRow key={tx.id} tx={tx} />)}</div>
        )}
      </Card>
    </div>
  );
}

function MiniStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted">{icon}{label}</p>
      <p className="tabular mt-1.5 truncate text-lg font-bold">{value}</p>
    </Card>
  );
}
