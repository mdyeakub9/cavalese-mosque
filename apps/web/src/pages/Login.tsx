import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { Button, Field, Input } from '../components/ui';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import i18n, { LANGUAGES } from '../lib/i18n';

export function LoginPage() {
  const { t } = useTranslation();
  const { user, loading, login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <div className="flex min-h-dvh items-center justify-center"><Loader2 className="size-6 animate-spin text-brand-500" /></div>;
  if (user) return <Navigate to="/" replace />;

  return (
    <div className="flex min-h-dvh flex-col bg-brand-800 md:flex-row">
      {/* Brand panel */}
      <div className="relative flex flex-col justify-between overflow-hidden px-6 pb-10 pt-10 text-white md:w-1/2 md:p-14">
        <Pattern />
        <div className="relative flex items-center gap-3">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-11 rounded-2xl ring-1 ring-white/20" />
          <div>
            <p className="font-bold">{t('mosque')}</p>
            <p className="text-sm text-white/60">{t('appName')}</p>
          </div>
        </div>
        <div className="relative mt-10 md:mt-0">
          <p className="font-serif text-3xl text-gold-300"><span dir="rtl" lang="ar">بِسْمِ ٱللَّٰهِ</span></p>
          <h1 className="mt-3 max-w-sm text-[34px] font-bold leading-[1.1] tracking-tight md:text-5xl">{t('login.subtitle')}</h1>
        </div>
      </div>

      {/* Form */}
      <div className="flex flex-1 items-start justify-center rounded-t-[32px] bg-surface px-6 pb-10 pt-8 md:items-center md:rounded-none">
        <form
          className="w-full max-w-sm space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              await login(identifier.trim(), password);
            } catch (err) {
              setError(err instanceof ApiError ? err.message : t('common.error'));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight">{t('login.title')}</h2>
          </div>
          <Field label={t('login.identifier')}>
            <Input autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required placeholder="name@email.com / +39…" />
          </Field>
          <Field label={t('login.password')}>
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-expense">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>{t('login.submit')}</Button>
          <p className="pt-2 text-center text-sm text-muted">{t('login.footer')}</p>
          <div className="flex justify-center gap-1 pt-4">
            {LANGUAGES.map((l) => (
              <button
                type="button"
                key={l.code}
                onClick={() => i18n.changeLanguage(l.code)}
                className={`rounded-full px-3 py-1.5 text-sm ${i18n.language === l.code ? 'bg-brand-100 font-semibold text-brand-800' : 'text-muted hover:bg-black/5'}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}

/** Subtle geometric (Islamic star) pattern used on brand surfaces. */
export function Pattern({ className = '' }: { className?: string }) {
  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full opacity-[0.07] ${className}`} aria-hidden>
      <defs>
        <pattern id="star" width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M28 4l6 14 14-6-6 14 14 6-14 6 6 14-14-6-6 14-6-14-14 6 6-14-14-6 14-6-6-14 14 6z" fill="none" stroke="white" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#star)" />
    </svg>
  );
}
