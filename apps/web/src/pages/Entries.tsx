import { useQuery } from '@tanstack/react-query';
import { Lock, ReceiptText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { EntryRow } from '../components/EntryRow';
import { MobileMenuButton, useEntrySheet } from '../components/Layout';
import { Badge, Card, Chip, EmptyState, ErrorBox, MonthSwitcher, PageHeader, Spinner } from '../components/ui';
import { api, qs, type MonthSummary, type Transaction } from '../lib/api';
import { useAuth } from '../lib/auth';
import { currentYm, longDate, money } from '../lib/format';
import { useCategories } from '../lib/queries';

type ListRes = { items: Transaction[]; total: number; inCents: number; outCents: number };

export function EntriesPage() {
  const { t } = useTranslation();
  const { canWrite } = useAuth();
  const openEntry = useEntrySheet();
  const [params, setParams] = useSearchParams();
  const ym = { year: Number(params.get('year')) || currentYm().year, month: Number(params.get('month')) || currentYm().month };
  const [kind, setKind] = useState<'' | 'INCOME' | 'EXPENSE'>('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [search, setSearch] = useState('');
  const categories = useCategories().data ?? [];

  const list = useQuery({
    queryKey: ['transactions', ym, kind, categoryId, search],
    queryFn: () => api.get<ListRes>(`/transactions${qs({ ...ym, kind, categoryId, search, pageSize: 200 })}`),
  });
  const month = useQuery({ queryKey: ['month', ym.year, ym.month], queryFn: () => api.get<MonthSummary>(`/months/${ym.year}/${ym.month}`) });
  const closed = month.data?.status === 'CLOSED';

  // Group entries by day, like a bank statement.
  const groups = useMemo(() => {
    const m = new Map<string, Transaction[]>();
    for (const tx of list.data?.items ?? []) {
      const d = tx.date.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), tx]);
    }
    return [...m.entries()];
  }, [list.data]);

  return (
    <div>
      <PageHeader
        title={t('entries.title')}
        actions={<MobileMenuButton />}
      />
      <div className="space-y-3 px-4 md:px-0">
        <div className="flex items-center justify-between gap-2">
          <MonthSwitcher value={ym} onChange={(v) => setParams({ year: String(v.year), month: String(v.month) })} />
          {closed && <Badge tone="gold"><Lock className="size-3" />{t('status.CLOSED')}</Badge>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-xs font-medium text-muted">{t('entries.totalIn')}</p>
            <p className="tabular mt-1 text-xl font-bold text-income">{money(list.data?.inCents ?? 0)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-muted">{t('entries.totalOut')}</p>
            <p className="tabular mt-1 text-xl font-bold text-expense">{money(list.data?.outCents ?? 0)}</p>
          </Card>
        </div>

        <div className="flex items-center gap-2 rounded-2xl bg-white px-4 shadow-[var(--shadow-card)] ring-1 ring-line/70">
          <Search className="size-4 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('common.search')} className="h-11 flex-1 bg-transparent outline-none" />
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
          <Chip active={!kind && !categoryId} onClick={() => { setKind(''); setCategoryId(''); }}>{t('common.all')}</Chip>
          <Chip active={kind === 'INCOME' && !categoryId} onClick={() => { setKind('INCOME'); setCategoryId(''); }}>{t('kind.INCOME')}</Chip>
          <Chip active={kind === 'EXPENSE' && !categoryId} onClick={() => { setKind('EXPENSE'); setCategoryId(''); }}>{t('kind.EXPENSE')}</Chip>
          {categories.filter((c) => c.active).map((c) => (
            <Chip key={c.id} active={categoryId === c.id} onClick={() => { setCategoryId(c.id); setKind(''); }}>{c.name}</Chip>
          ))}
        </div>

        {list.isLoading ? <Spinner /> : list.error ? <ErrorBox error={list.error} onRetry={() => list.refetch()} /> : groups.length === 0 ? (
          <Card>
            <EmptyState
              icon={<ReceiptText />}
              title={t('entries.empty')}
              action={canWrite && !closed ? <button onClick={() => openEntry()} className="text-sm font-semibold text-brand-700">+ {t('nav.add')}</button> : undefined}
            />
          </Card>
        ) : (
          groups.map(([day, items]) => (
            <section key={day}>
              <h3 className="px-1 pb-2 pt-2 text-[13px] font-semibold capitalize text-muted">{longDate(day)}</h3>
              <Card className="divide-y divide-line/70 overflow-hidden">
                {items.map((tx) => (
                  <EntryRow key={tx.id} tx={tx} onClick={canWrite && !closed ? () => openEntry({ edit: tx }) : undefined} />
                ))}
              </Card>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
