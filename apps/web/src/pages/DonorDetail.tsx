import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { MessageCircle, Pencil, Phone, Plus, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { DonorSheet } from '../components/DonorSheet';
import { EntryRow } from '../components/EntryRow';
import { useEntrySheet } from '../components/Layout';
import { Avatar, Badge, Button, Card, EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';
import { api, type DonorDetail } from '../lib/api';
import { useAuth } from '../lib/auth';
import { currentYm, money, monthName } from '../lib/format';

export function DonorDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { canWrite } = useAuth();
  const openEntry = useEntrySheet();
  const [editing, setEditing] = useState(false);
  const q = useQuery({ queryKey: ['donor', Number(id)], queryFn: () => api.get<DonorDetail>(`/donors/${id}`) });

  if (q.isLoading) return <Spinner className="py-40" />;
  if (q.error || !q.data) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  const now = currentYm();
  const pastDues = d.dues.filter((x) => x.year < now.year || (x.year === now.year && x.month <= now.month));
  const unpaid = pastDues.filter((x) => x.status !== 'PAID');
  const unpaidCents = unpaid.reduce((s, x) => s + x.expectedCents - x.paidCents, 0);
  const tel = d.phone?.replace(/[^\d+]/g, '');

  return (
    <div>
      <PageHeader back title="" actions={canWrite && <Button size="sm" variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>{t('common.edit')}</Button>} />
      <div className="space-y-4 px-4 md:px-0">
        <div className="flex flex-col items-center text-center">
          <Avatar name={d.name} size={76} />
          <h1 className="mt-3 text-2xl font-bold tracking-tight">{d.name}</h1>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            <Badge tone={d.type === 'MONTHLY' ? 'green' : 'neutral'}>{t(`donorType.${d.type}`)}</Badge>
            {d.group && <Badge tone="blue">{d.group.name}</Badge>}
            {!d.active && <Badge tone="red">{t('common.inactive')}</Badge>}
          </div>
          {tel && (
            <div className="mt-4 flex gap-2">
              <a href={`tel:${tel}`}><Button size="sm" variant="secondary" icon={<Phone className="size-4" />}>{d.phone}</Button></a>
              <a href={`https://wa.me/${tel.replace('+', '')}`} target="_blank" rel="noreferrer">
                <Button size="sm" variant="secondary" icon={<MessageCircle className="size-4" />}>WhatsApp</Button>
              </a>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-xs font-medium text-muted">{t('donors.totalGiven')}</p>
            <p className="tabular mt-1 text-xl font-bold text-income">{money(d.totalGivenCents)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-muted">{d.type === 'MONTHLY' ? t('unpaid.totalDue') : t('donors.monthlyAmount')}</p>
            <p className={clsx('tabular mt-1 text-xl font-bold', unpaidCents > 0 ? 'text-expense' : '')}>
              {d.type === 'MONTHLY' ? money(unpaidCents) : '—'}
            </p>
          </Card>
        </div>

        {canWrite && (
          <Button size="lg" className="w-full" icon={<Plus className="size-5" />} onClick={() => openEntry({ kind: 'INCOME', donorId: d.id })}>
            {t('donors.addPayment')}
          </Button>
        )}

        {d.type === 'MONTHLY' && d.dues.length > 0 && (
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{t('donors.dues')}</h2>
              {d.monthlyAmountCents && <span className="text-sm text-muted">{t('donors.perMonth', { amount: money(d.monthlyAmountCents, { compact: true }) })}</span>}
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {[...d.dues].reverse().slice(-24).map((x) => {
                const future = x.year > now.year || (x.year === now.year && x.month > now.month);
                return (
                  <div
                    key={x.id}
                    title={`${money(x.paidCents)} / ${money(x.expectedCents)}`}
                    className={clsx(
                      'rounded-xl px-2 py-2 text-center text-xs font-semibold',
                      x.status === 'PAID' && 'bg-brand-50 text-brand-700',
                      x.status === 'PARTIAL' && 'bg-gold-100 text-gold-700',
                      x.status === 'UNPAID' && !future && 'bg-red-50 text-expense',
                      x.status === 'UNPAID' && future && 'bg-black/[0.03] text-muted',
                    )}
                  >
                    <span className="block capitalize">{monthName(x.year, x.month, 'short')}</span>
                    <span className="block text-[10px] font-medium opacity-70">{x.year}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <Card className="overflow-hidden">
          <h2 className="px-5 pb-1 pt-4 font-semibold">{t('donors.history')}</h2>
          {d.transactions.length === 0 ? (
            <EmptyState icon={<ReceiptText />} title={t('donors.noHistory')} />
          ) : (
            <div className="divide-y divide-line/70 pb-1">
              {d.transactions.map((tx) => <EntryRow key={tx.id} tx={{ ...tx, donor: null }} />)}
            </div>
          )}
        </Card>
      </div>
      <DonorSheet open={editing} donor={{ ...d, unpaidMonths: 0, unpaidCents: 0 }} onClose={() => setEditing(false)} />
    </div>
  );
}
