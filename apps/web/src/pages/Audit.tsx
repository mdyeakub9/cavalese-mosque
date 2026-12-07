import { useInfiniteQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { ChevronDown, History } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Avatar, Badge, Button, Card, Chip, EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';
import { api, qs } from '../lib/api';
import { longDate, money, monthName } from '../lib/format';

type Rec = Record<string, unknown> | null;
type Item = {
  id: number; action: string; table: string; recordId: number | null; at: string;
  before: Rec; after: Rec; user: { id: number; name: string; role: string } | null;
};
type Page = { items: Item[]; total: number; page: number; pageSize: number };

const GROUPS = ['entries', 'donors', 'months', 'users', 'settings', 'logins'] as const;
type Group = (typeof GROUPS)[number];

const HIDDEN = new Set(['id', 'createdAt', 'updatedAt', 'createdById', 'createdBy', 'monthId', 'passwordHash', 'allocations', 'categoryId', 'donorId', 'fundId', 'groupId', 'closedById']);

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
const nameOf = (v: unknown) => (v && typeof v === 'object' && 'name' in v ? str((v as { name: unknown }).name) : '');

export function AuditPage() {
  const { t } = useTranslation();
  const [group, setGroup] = useState<Group | ''>('');
  const q = useInfiniteQuery({
    queryKey: ['audit', group],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<Page>(`/audit${qs({ group, page: pageParam, pageSize: 50 })}`),
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
  });

  const days = useMemo(() => {
    const m = new Map<string, Item[]>();
    for (const it of q.data?.pages.flatMap((p) => p.items) ?? []) {
      const d = it.at.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), it]);
    }
    return [...m.entries()];
  }, [q.data]);

  return (
    <div>
      <PageHeader back title={t('audit.title')} subtitle={t('audit.subtitle')} />
      <div className="space-y-3 px-4 md:px-0">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
          <Chip active={!group} onClick={() => setGroup('')}>{t('common.all')}</Chip>
          {GROUPS.map((g) => <Chip key={g} active={group === g} onClick={() => setGroup(g)}>{t(`audit.group.${g}`)}</Chip>)}
        </div>

        {q.isLoading ? <Spinner /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : days.length === 0 ? (
          <Card><EmptyState icon={<History />} title={t('audit.empty')} /></Card>
        ) : (
          <>
            {days.map(([day, items]) => (
              <section key={day}>
                <h3 className="px-1 pb-2 pt-2 text-[13px] font-semibold capitalize text-muted">{longDate(day)}</h3>
                <Card className="divide-y divide-line/70 overflow-hidden">
                  {items.map((it) => <AuditRow key={it.id} it={it} />)}
                </Card>
              </section>
            ))}
            {q.hasNextPage && (
              <Button variant="secondary" className="w-full" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
                {t('audit.more')}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function AuditRow({ it }: { it: Item }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rec = it.after ?? it.before ?? {};
  const time = new Date(it.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // One-line description of the changed record.
  let what = '';
  if (it.table === 'Transaction') {
    const kind = t(`kind.${str(rec.kind)}`);
    what = `${kind} ${money(Number(rec.amountCents ?? 0))} · ${nameOf(rec.category)}${nameOf(rec.donor) ? ` · ${nameOf(rec.donor)}` : ''}`;
  } else if (it.table === 'Month') {
    const y = Number(rec.year), m = Number(rec.month);
    what = y && m ? monthName(y, m) : '';
    if (it.action === 'reopen' && it.after?.reason) what += ` · "${str(it.after.reason)}"`;
  } else if (it.table === 'Setting') {
    what = str(rec.mosqueName);
  } else {
    what = str(rec.name);
  }

  const changes =
    it.action === 'update' && it.before && it.after
      ? Object.keys(it.after)
          .filter((k) => !HIDDEN.has(k) && JSON.stringify(it.before![k]) !== JSON.stringify(it.after![k]))
          .map((k) => ({ k, from: fmt(k, it.before![k], t), to: fmt(k, it.after![k], t) }))
      : [];

  const tone = it.action === 'delete' ? 'red' : it.action === 'create' ? 'green' : it.action === 'close' || it.action === 'reopen' ? 'gold' : it.action === 'login' ? 'neutral' : 'blue';

  return (
    <div className="px-4 py-3">
      <button className="flex w-full items-start gap-3 text-left" onClick={() => changes.length && setOpen(!open)} disabled={!changes.length}>
        <Avatar name={it.user?.name ?? '?'} size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px]">
            <span className="font-semibold">{it.user?.name ?? '—'}</span>{' '}
            <span className="text-muted">{t(`audit.action.${it.action}`, { defaultValue: it.action })}</span>{' '}
            <span className="font-medium">{t(`audit.table.${it.table}`, { defaultValue: it.table })}</span>
          </p>
          {what && <p className="mt-0.5 truncate text-[13px] text-muted">{what}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="tabular text-xs text-muted">{time}</span>
          <Badge tone={tone}>{t(`audit.action.${it.action}`, { defaultValue: it.action })}</Badge>
        </div>
        {changes.length > 0 && <ChevronDown className={clsx('mt-1 size-4 shrink-0 text-muted transition', open && 'rotate-180')} />}
      </button>
      {open && (
        <div className="ml-12 mt-2 space-y-1 rounded-xl bg-black/[0.03] p-3 text-[13px]">
          {changes.map((c) => (
            <p key={c.k}>
              <span className="text-muted">{t(`audit.field.${c.k}`, { defaultValue: c.k })}:</span>{' '}
              <span className="text-expense line-through">{c.from || '—'}</span> → <span className="font-semibold text-income">{c.to || '—'}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function fmt(key: string, v: unknown, t: TFunction): string {
  if (v === null || v === undefined) return '';
  const enumKey = { type: 'donorType', kind: 'kind', method: 'method', role: 'role', status: 'status' }[key];
  if (enumKey && typeof v === 'string') return String(t(`${enumKey}.${v}`, { defaultValue: v }));
  if (typeof v === 'boolean') return String(t(v ? 'common.yes' : 'common.no'));
  if (key.endsWith('Cents') && typeof v === 'number') return money(v);
  if (typeof v === 'object') return nameOf(v) || JSON.stringify(v);
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) return v.slice(0, 10);
  return String(v);
}
