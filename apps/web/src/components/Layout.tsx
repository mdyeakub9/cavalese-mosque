import clsx from 'clsx';
import { CalendarCheck, HandCoins, Home, Plus, ReceiptText, Settings2, Users } from 'lucide-react';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, Link } from 'react-router';
import type { Kind, Transaction } from '../lib/api';
import { useAuth } from '../lib/auth';
import { EntrySheet } from './EntrySheet';
import { Avatar } from './ui';

type EntryOpts = { kind?: Kind; donorId?: number; edit?: Transaction };
const EntryCtx = createContext<(opts?: EntryOpts) => void>(() => {});
/** Opens the add/edit entry sheet from anywhere. */
export const useEntrySheet = () => useContext(EntryCtx);

function Brand() {
  const { t } = useTranslation();
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-9" />
      <div className="leading-tight">
        <p className="text-[15px] font-bold">{t('appName')}</p>
        <p className="text-xs text-muted">{t('mosque')}</p>
      </div>
    </Link>
  );
}

export function Layout() {
  const { t } = useTranslation();
  const { user, canWrite } = useAuth();
  const [entry, setEntry] = useState<EntryOpts | null>(null);

  const items: { to: string; label: string; icon: ReactNode; end?: boolean }[] = [
    { to: '/', label: t('nav.home'), icon: <Home />, end: true },
    { to: '/entries', label: t('nav.entries'), icon: <ReceiptText /> },
    { to: '/donors', label: t('nav.donors'), icon: <Users /> },
    { to: '/unpaid', label: t('nav.unpaid'), icon: <HandCoins /> },
  ];

  return (
    <EntryCtx.Provider value={(o) => setEntry(o ?? {})}>
      <div className="min-h-dvh w-full max-w-full md:flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-white px-4 py-6 md:flex">
          <Brand />
          {canWrite && (
            <button
              onClick={() => setEntry({})}
              className="mt-7 flex h-11 items-center justify-center gap-2 rounded-full bg-brand-700 font-semibold text-white shadow-[var(--shadow-float)] transition hover:bg-brand-800"
            >
              <Plus className="size-5" /> {t('nav.add')}
            </button>
          )}
          <nav className="mt-6 flex flex-col gap-1">
            {[...items, { to: '/months', label: t('nav.months'), icon: <CalendarCheck />, end: false }, { to: '/more', label: t('nav.more'), icon: <Settings2 />, end: false }].map((i) => (
              <NavLink
                key={i.to}
                to={i.to}
                end={i.end}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition [&_svg]:size-5',
                    isActive ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-black/[0.03] hover:text-ink',
                  )
                }
              >
                {i.icon}
                {i.label}
              </NavLink>
            ))}
          </nav>
          {user && (
            <Link to="/more" className="mt-auto flex items-center gap-3 rounded-2xl p-2 hover:bg-black/[0.03]">
              <Avatar name={user.name} size={36} />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="text-xs text-muted">{t(`role.${user.role}`)}</p>
              </div>
            </Link>
          )}
        </aside>

        <main className="min-w-0 flex-1 overflow-x-clip pt-[env(safe-area-inset-top)] pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-10">
          <div className="mx-auto max-w-3xl md:px-8">
            <Outlet />
          </div>
        </main>

        {/* Mobile bottom navigation */}
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-white/95 px-[env(safe-area-inset-left)] backdrop-blur-xl md:hidden">
          <div className="mx-auto flex max-w-md items-end justify-around px-2 pt-1.5">
            {items.slice(0, 2).map((i) => <TabLink key={i.to} {...i} />)}
            {canWrite ? (
              <button
                onClick={() => setEntry({})}
                aria-label={t('nav.add')}
                className="-mt-6 flex size-14 items-center justify-center rounded-full bg-brand-700 text-white shadow-[var(--shadow-float)] ring-4 ring-white transition active:scale-95"
              >
                <Plus className="size-7" strokeWidth={2.4} />
              </button>
            ) : null}
            {items.slice(2).map((i) => <TabLink key={i.to} {...i} />)}
            {!canWrite && <TabLink to="/more" label={t('nav.more')} icon={<Settings2 />} />}
          </div>
        </nav>
      </div>
      <EntrySheet opts={entry} onClose={() => setEntry(null)} />
    </EntryCtx.Provider>
  );
}

function TabLink({ to, label, icon, end }: { to: string; label: string; icon: ReactNode; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx('flex w-16 flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition [&_svg]:size-[22px]', isActive ? 'text-brand-700' : 'text-muted')
      }
    >
      {icon}
      <span className="truncate">{label}</span>
    </NavLink>
  );
}

/** Small avatar button for mobile page headers that leads to "More". */
export function MobileMenuButton() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Link to="/more" className="md:hidden" aria-label="More">
      <Avatar name={user.name} size={38} />
    </Link>
  );
}
