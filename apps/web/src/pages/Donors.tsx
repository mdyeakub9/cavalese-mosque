import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Search, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DonorSheet } from '../components/DonorSheet';
import { MobileMenuButton } from '../components/Layout';
import { Avatar, Badge, Button, Card, Chip, EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';
import { api, qs, type Donor } from '../lib/api';
import { useAuth } from '../lib/auth';
import { money } from '../lib/format';
import { useGroups } from '../lib/queries';

export function DonorsPage() {
  const { t } = useTranslation();
  const { canWrite } = useAuth();
  const [search, setSearch] = useState('');
  const [type, setType] = useState<'' | 'MONTHLY' | 'ONE_TIME'>('');
  const [groupId, setGroupId] = useState<number | ''>('');
  const [adding, setAdding] = useState(false);
  const groups = useGroups().data ?? [];
  const q = useQuery({
    queryKey: ['donors', search, type, groupId],
    queryFn: () => api.get<Donor[]>(`/donors${qs({ search, type, groupId })}`),
  });

  return (
    <div>
      <PageHeader
        title={t('donors.title')}
        subtitle={q.data ? `${q.data.length}` : undefined}
        actions={
          <>
            {canWrite && <Button size="sm" variant="secondary" icon={<UserPlus className="size-4" />} onClick={() => setAdding(true)}>{t('common.add')}</Button>}
            <MobileMenuButton />
          </>
        }
      />
      <div className="space-y-3 px-4 md:px-0">
        <div className="flex items-center gap-2 rounded-2xl bg-white px-4 shadow-[var(--shadow-card)] ring-1 ring-line/70">
          <Search className="size-4 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('common.search')} className="h-11 flex-1 bg-transparent outline-none" />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
          <Chip active={!type && !groupId} onClick={() => { setType(''); setGroupId(''); }}>{t('common.all')}</Chip>
          <Chip active={type === 'MONTHLY'} onClick={() => setType(type === 'MONTHLY' ? '' : 'MONTHLY')}>{t('donorType.MONTHLY')}</Chip>
          <Chip active={type === 'ONE_TIME'} onClick={() => setType(type === 'ONE_TIME' ? '' : 'ONE_TIME')}>{t('donorType.ONE_TIME')}</Chip>
          {groups.map((g) => (
            <Chip key={g.id} active={groupId === g.id} onClick={() => setGroupId(groupId === g.id ? '' : g.id)}>{g.name}</Chip>
          ))}
        </div>

        {q.isLoading ? <Spinner /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !q.data?.length ? (
          <Card>
            <EmptyState icon={<Users />} title={t('donors.empty')} action={canWrite ? <Button size="sm" onClick={() => setAdding(true)}>{t('donors.add')}</Button> : undefined} />
          </Card>
        ) : (
          <Card className="divide-y divide-line/70 overflow-hidden">
            {q.data.map((d) => (
              <Link key={d.id} to={`/donors/${d.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-black/[0.02]">
                <Avatar name={d.name} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-[15px] font-semibold ${d.active ? '' : 'text-muted line-through'}`}>{d.name}</p>
                  <p className="truncate text-[13px] text-muted">
                    {d.type === 'MONTHLY' && d.monthlyAmountCents ? t('donors.perMonth', { amount: money(d.monthlyAmountCents, { compact: true }) }) : t('donorType.ONE_TIME')}
                    {d.group ? ` · ${d.group.name}` : ''}
                  </p>
                </div>
                {d.unpaidMonths > 0 ? (
                  <Badge tone={d.unpaidMonths >= 3 ? 'red' : 'gold'}>{t('donors.monthsDue', { count: d.unpaidMonths })}</Badge>
                ) : d.type === 'MONTHLY' ? (
                  <Badge tone="green">{t('donors.upToDate')}</Badge>
                ) : null}
                <ChevronRight className="size-4 text-muted" />
              </Link>
            ))}
          </Card>
        )}
      </div>
      <DonorSheet open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
