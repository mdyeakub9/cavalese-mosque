import { useQuery } from '@tanstack/react-query';
import { HandCoins, MessageCircle, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MobileMenuButton, useEntrySheet } from '../components/Layout';
import { Avatar, Badge, Card, Chip, EmptyState, ErrorBox, MonthSwitcher, PageHeader, Spinner } from '../components/ui';
import { api, qs, type UnpaidList } from '../lib/api';
import { useAuth } from '../lib/auth';
import { currentYm, money, monthName } from '../lib/format';
import { useGroups } from '../lib/queries';

export function UnpaidPage() {
  const { t } = useTranslation();
  const { canWrite } = useAuth();
  const openEntry = useEntrySheet();
  const [ym, setYm] = useState(currentYm());
  const [groupId, setGroupId] = useState<number | ''>('');
  const groups = useGroups().data ?? [];
  const q = useQuery({
    queryKey: ['unpaid', ym, groupId],
    queryFn: () => api.get<UnpaidList>(`/dues/unpaid${qs({ ...ym, groupId })}`),
  });

  const reminder = (row: UnpaidList['donors'][number]) => {
    const months = row.months.map((m) => monthName(m.year, m.month, 'short')).join(', ');
    const text = t('unpaid.reminderText', { name: row.donor.name, months, amount: money(row.totalDueCents) });
    const phone = row.donor.phone?.replace(/[^\d]/g, '');
    return `https://wa.me/${phone ?? ''}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div>
      <PageHeader title={t('unpaid.title')} subtitle={t('unpaid.subtitle', { month: monthName(ym.year, ym.month) })} actions={<MobileMenuButton />} />
      <div className="space-y-3 px-4 md:px-0">
        <MonthSwitcher value={ym} onChange={setYm} />

        <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-gold-300 to-gold-500 p-5 text-brand-900">
          <p className="text-sm font-medium opacity-80">{t('unpaid.totalDue')}</p>
          <p className="tabular mt-1 text-4xl font-bold tracking-tight">{money(q.data?.totalDueCents ?? 0)}</p>
          <p className="mt-1 text-sm font-medium opacity-80">{t('unpaid.donorsCount', { count: q.data?.donors.length ?? 0 })}</p>
          <HandCoins className="absolute -bottom-3 -right-3 size-28 opacity-15" />
        </section>

        {groups.length > 0 && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
            <Chip active={!groupId} onClick={() => setGroupId('')}>{t('common.all')}</Chip>
            {groups.map((g) => <Chip key={g.id} active={groupId === g.id} onClick={() => setGroupId(g.id)}>{g.name}</Chip>)}
          </div>
        )}

        {q.isLoading ? <Spinner /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !q.data?.donors.length ? (
          <Card><EmptyState icon={<HandCoins />} title={t('unpaid.empty')} /></Card>
        ) : (
          <Card className="divide-y divide-line/70 overflow-hidden">
            {q.data.donors.map((row) => (
              <div key={row.donor.id} className="flex items-center gap-3 px-4 py-3">
                <Link to={`/donors/${row.donor.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={row.donor.name} />
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{row.donor.name}</p>
                    <p className="truncate text-[13px] capitalize text-muted">
                      {row.months.slice(0, 4).map((m) => monthName(m.year, m.month, 'short')).join(', ')}
                      {row.months.length > 4 ? ` +${row.months.length - 4}` : ''}
                    </p>
                  </div>
                </Link>
                <div className="text-right">
                  <p className="tabular text-[15px] font-bold text-expense">{money(row.totalDueCents)}</p>
                  <Badge tone={row.months.length >= 3 ? 'red' : 'gold'}>{t('unpaid.months', { count: row.months.length })}</Badge>
                </div>
                <div className="flex flex-col gap-1.5">
                  {row.donor.phone && (
                    <a href={reminder(row)} target="_blank" rel="noreferrer" aria-label={t('unpaid.remind')} className="flex size-9 items-center justify-center rounded-full bg-[#25D366]/10 text-[#128C7E] hover:bg-[#25D366]/20">
                      <MessageCircle className="size-4" />
                    </a>
                  )}
                  {canWrite && (
                    <button onClick={() => openEntry({ kind: 'INCOME', donorId: row.donor.id })} aria-label={t('donors.addPayment')} className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100">
                      <Plus className="size-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
