import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, ChevronRight, FolderTree, Globe, History, KeyRound, Landmark, LogOut, Settings, Tags, UserCog, Users } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Avatar, Badge, Button, Card, Field, IconTile, Input, PageHeader, Segmented, Select, Sheet, Spinner } from '../components/ui';
import { api, ApiError, type Category, type Fund, type Group, type Kind, type Role, type Settings as SettingsT, type User } from '../lib/api';
import { useAuth } from '../lib/auth';
import i18n, { LANGUAGES } from '../lib/i18n';
import { useCategories, useFunds, useGroups } from '../lib/queries';

function Row({ icon, label, to, onClick, right, tone }: { icon: ReactNode; label: string; to?: string; onClick?: () => void; right?: ReactNode; tone?: 'red' }) {
  const inner = (
    <>
      <IconTile tone={tone === 'red' ? 'red' : 'neutral'}>{icon}</IconTile>
      <span className={`flex-1 text-[15px] font-medium ${tone === 'red' ? 'text-expense' : ''}`}>{label}</span>
      {right ?? <ChevronRight className="size-4 text-muted" />}
    </>
  );
  const cls = 'flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-black/[0.02]';
  return to ? <Link to={to} className={cls}>{inner}</Link> : <button onClick={onClick} className={cls}>{inner}</button>;
}

export function MorePage() {
  const { t } = useTranslation();
  const { user, isAdmin, logout } = useAuth();
  const nav = useNavigate();
  const [pw, setPw] = useState(false);
  if (!user) return null;
  return (
    <div>
      <PageHeader title={t('more.title')} />
      <div className="space-y-5 px-4 md:px-0">
        <Card className="flex items-center gap-4 p-5">
          <Avatar name={user.name} size={56} />
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{user.name}</p>
            <p className="truncate text-sm text-muted">{user.email ?? user.phone}</p>
            <div className="mt-1"><Badge tone="green">{t(`role.${user.role}`)}</Badge></div>
          </div>
        </Card>

        <Card className="divide-y divide-line/70 overflow-hidden">
          <Row icon={<CalendarCheck className="size-5" />} label={t('nav.months')} to="/months" />
        </Card>

        <section>
          <h2 className="px-1 pb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">{t('more.language')}</h2>
          <Card className="p-2">
            <div className="flex items-center gap-2 px-2"><Globe className="size-4 text-muted" />
              <Segmented
                className="flex-1"
                value={(i18n.resolvedLanguage ?? 'bn') as 'bn' | 'en' | 'it'}
                onChange={(l) => i18n.changeLanguage(l)}
                options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
              />
            </div>
          </Card>
        </section>

        {isAdmin && (
          <section>
            <h2 className="px-1 pb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">{t('more.admin')}</h2>
            <Card className="divide-y divide-line/70 overflow-hidden">
              <Row icon={<History className="size-5" />} label={t('audit.title')} to="/admin/audit" />
              <Row icon={<UserCog className="size-5" />} label={t('more.users')} to="/admin/users" />
              <Row icon={<Users className="size-5" />} label={t('more.groups')} to="/admin/groups" />
              <Row icon={<Tags className="size-5" />} label={t('more.categories')} to="/admin/categories" />
              <Row icon={<Landmark className="size-5" />} label={t('more.funds')} to="/admin/funds" />
              <Row icon={<Settings className="size-5" />} label={t('more.settings')} to="/admin/settings" />
            </Card>
          </section>
        )}

        <section>
          <h2 className="px-1 pb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">{t('more.account')}</h2>
          <Card className="divide-y divide-line/70 overflow-hidden">
            <Row icon={<KeyRound className="size-5" />} label={t('more.changePassword')} onClick={() => setPw(true)} />
            <Row icon={<LogOut className="size-5" />} label={t('more.logout')} tone="red" right={<span />} onClick={async () => { await logout(); nav('/login'); }} />
          </Card>
        </section>
      </div>
      <ChangePasswordSheet open={pw} onClose={() => setPw(false)} />
    </div>
  );
}

function ChangePasswordSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const m = useMutation({
    mutationFn: () => api.post('/auth/change-password', { currentPassword: cur, newPassword: next }),
    onSuccess: () => { setMsg(t('more.passwordChanged')); setCur(''); setNext(''); },
    onError: (e) => setMsg(e instanceof ApiError ? e.message : String(e)),
  });
  return (
    <Sheet open={open} onClose={onClose} title={t('more.changePassword')}>
      <form className="space-y-4 pb-2" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <Field label={t('more.currentPassword')}><Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required /></Field>
        <Field label={t('more.newPassword')}><Input type="password" value={next} onChange={(e) => setNext(e.target.value)} minLength={8} required /></Field>
        {msg && <p className="rounded-xl bg-black/[0.03] px-4 py-3 text-sm">{msg}</p>}
        <Button type="submit" size="lg" className="w-full" loading={m.isPending}>{t('common.save')}</Button>
      </form>
    </Sheet>
  );
}

/* ------------------------------- Admin pages ------------------------------- */

export function UsersAdminPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['users'], queryFn: () => api.get<User[]>('/users') });
  const [edit, setEdit] = useState<Partial<User> | null>(null);
  return (
    <div>
      <PageHeader back title={t('more.users')} actions={<Button size="sm" variant="secondary" onClick={() => setEdit({ role: 'TREASURER' })}>{t('more.addUser')}</Button>} />
      <div className="px-4 md:px-0">
        {q.isLoading ? <Spinner /> : (
          <Card className="divide-y divide-line/70 overflow-hidden">
            {q.data?.map((u) => (
              <button key={u.id} onClick={() => setEdit(u)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-black/[0.02]">
                <Avatar name={u.name} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-semibold ${u.active === false ? 'text-muted line-through' : ''}`}>{u.name}</p>
                  <p className="truncate text-[13px] text-muted">{u.email ?? u.phone}</p>
                </div>
                <Badge tone={u.role === 'ADMIN' ? 'gold' : u.role === 'TREASURER' ? 'green' : 'neutral'}>{t(`role.${u.role}`)}</Badge>
              </button>
            ))}
          </Card>
        )}
      </div>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? edit.name : t('more.addUser')}>
        {edit && <UserForm user={edit} onDone={() => { qc.invalidateQueries({ queryKey: ['users'] }); setEdit(null); }} />}
      </Sheet>
    </div>
  );
}

function UserForm({ user, onDone }: { user: Partial<User>; onDone: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(user.name ?? '');
  const [email, setEmail] = useState(user.email ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [role, setRole] = useState<Role>(user.role ?? 'MEMBER');
  const [password, setPassword] = useState('');
  const [active, setActive] = useState(user.active ?? true);
  const [error, setError] = useState('');
  const m = useMutation({
    mutationFn: () => {
      const body = { name, email: email || null, phone: phone || null, role, active, ...(password ? { password } : {}) };
      return user.id ? api.patch(`/users/${user.id}`, body) : api.post('/users', body);
    },
    onSuccess: onDone,
    onError: (e) => setError(e instanceof ApiError ? e.message : String(e)),
  });
  return (
    <form className="space-y-4 pb-2" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Field label={t('donors.name')}><Input value={name} onChange={(e) => setName(e.target.value)} required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('donors.email')}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label={t('donors.phone')}><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      </div>
      <Field label="Role">
        <Segmented value={role} onChange={setRole} options={(['ADMIN', 'TREASURER', 'MEMBER'] as const).map((r) => ({ value: r, label: t(`role.${r}`) }))} />
      </Field>
      <Field label={t('login.password')} hint={user.id ? t('common.optional') : 'min. 8'}>
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required={!user.id} />
      </Field>
      {user.id && (
        <label className="flex items-center justify-between rounded-2xl border border-line px-4 py-3">
          <span className="text-sm font-medium">{t('common.active')}</span>
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-5 accent-brand-700" />
        </label>
      )}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-expense">{error}</p>}
      <Button type="submit" size="lg" className="w-full" loading={m.isPending}>{t('common.save')}</Button>
    </form>
  );
}

/** Simple name list editor used for groups, categories and funds. */
function NameListPage<T extends { id: number; name: string }>({ title, icon, items, loading, extra, onAdd, onRename, kinds }: {
  title: string; icon: ReactNode; items: T[]; loading: boolean; extra?: (i: T) => ReactNode;
  onAdd: (name: string, kind?: Kind) => Promise<unknown>; onRename: (i: T, name: string) => Promise<unknown>; kinds?: boolean;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Kind>('INCOME');
  const [error, setError] = useState('');
  const run = async (fn: () => Promise<unknown>) => {
    setError('');
    try { await fn(); } catch (e) { setError(e instanceof ApiError ? e.message : String(e)); }
  };
  return (
    <div>
      <PageHeader back title={title} />
      <div className="space-y-3 px-4 md:px-0">
        <Card className="p-3">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(async () => { await onAdd(name.trim(), kinds ? kind : undefined); setName(''); }); }}>
            {kinds && (
              <Select className="w-36" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                <option value="INCOME">{t('kind.INCOME')}</option>
                <option value="EXPENSE">{t('kind.EXPENSE')}</option>
              </Select>
            )}
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('donors.name')} required />
            <Button type="submit">{t('common.add')}</Button>
          </form>
        </Card>
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-expense">{error}</p>}
        {loading ? <Spinner /> : (
          <Card className="divide-y divide-line/70 overflow-hidden">
            {items.map((i) => (
              <div key={i.id} className="flex items-center gap-3 px-4 py-3">
                <IconTile tone="neutral">{icon}</IconTile>
                <span className="flex-1 font-medium">{i.name}</span>
                {extra?.(i)}
                <button className="text-sm font-semibold text-brand-700" onClick={() => {
                  const n = prompt(t('common.edit'), i.name);
                  if (n && n.trim() && n !== i.name) run(() => onRename(i, n.trim()));
                }}>{t('common.edit')}</button>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}

export function GroupsAdminPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const q = useGroups();
  const inv = () => qc.invalidateQueries({ queryKey: ['groups'] });
  return (
    <NameListPage<Group>
      title={t('more.groups')} icon={<FolderTree className="size-5" />} items={q.data ?? []} loading={q.isLoading}
      extra={(g) => <span className="text-sm text-muted">{g.donorCount}</span>}
      onAdd={(name) => api.post('/groups', { name }).then(inv)}
      onRename={(g, name) => api.patch(`/groups/${g.id}`, { name }).then(inv)}
    />
  );
}

export function CategoriesAdminPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const q = useCategories();
  const inv = () => qc.invalidateQueries({ queryKey: ['categories'] });
  return (
    <NameListPage<Category>
      kinds title={t('more.categories')} icon={<Tags className="size-5" />} items={q.data ?? []} loading={q.isLoading}
      extra={(c) => (
        <>
          <Badge tone={c.kind === 'INCOME' ? 'green' : 'red'}>{t(`kind.${c.kind}`)}</Badge>
          <button className="text-sm text-muted" onClick={() => api.patch(`/categories/${c.id}`, { active: !c.active }).then(inv)}>
            {c.active ? t('common.active') : t('common.inactive')}
          </button>
        </>
      )}
      onAdd={(name, kind) => api.post('/categories', { name, kind }).then(inv)}
      onRename={(c, name) => api.patch(`/categories/${c.id}`, { name }).then(inv)}
    />
  );
}

export function FundsAdminPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const q = useFunds();
  const inv = () => qc.invalidateQueries({ queryKey: ['funds'] });
  return (
    <NameListPage<Fund>
      title={t('more.funds')} icon={<Landmark className="size-5" />} items={q.data ?? []} loading={q.isLoading}
      onAdd={(name) => api.post('/funds', { name }).then(inv)}
      onRename={(f, name) => api.patch(`/funds/${f.id}`, { name }).then(inv)}
    />
  );
}

export function SettingsAdminPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['settings'], queryFn: () => api.get<SettingsT>('/settings') });
  const [name, setName] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: () => api.patch('/settings', { mosqueName: name }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  });
  if (q.isLoading) return <Spinner />;
  return (
    <div>
      <PageHeader back title={t('more.settings')} />
      <Card className="mx-4 space-y-4 p-5 md:mx-0">
        <Field label={t('more.mosqueName')}>
          <Input value={name ?? q.data?.mosqueName ?? ''} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Button onClick={() => m.mutate()} loading={m.isPending} disabled={name === null}>{t('common.save')}</Button>
      </Card>
    </div>
  );
}
