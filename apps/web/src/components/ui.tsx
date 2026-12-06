import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { initials, monthName, shiftYm } from '../lib/format';

export function Card({ className, children, ...p }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx('rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-card)] ring-1 ring-line/70', className)} {...p}>
      {children}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
};
export function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...p }: BtnProps) {
  return (
    <button
      className={clsx(
        'inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100',
        size === 'sm' && 'h-9 px-3.5 text-sm',
        size === 'md' && 'h-11 px-5 text-[15px]',
        size === 'lg' && 'h-14 px-6 text-base',
        variant === 'primary' && 'bg-brand-700 text-white hover:bg-brand-800',
        variant === 'gold' && 'bg-gold-300 text-brand-900 hover:bg-gold-500',
        variant === 'secondary' && 'bg-brand-50 text-brand-800 hover:bg-brand-100',
        variant === 'ghost' && 'text-brand-800 hover:bg-brand-50',
        variant === 'danger' && 'bg-red-50 text-expense hover:bg-red-100',
        className,
      )}
      disabled={disabled || loading}
      {...p}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-muted">
        {label}
        {hint && <span className="text-xs font-normal">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-expense">{error}</span>}
    </label>
  );
}

const inputCls =
  'w-full h-12 rounded-2xl border border-line bg-white px-4 text-ink outline-none transition placeholder:text-muted/60 focus:border-brand-400 focus:ring-4 focus:ring-brand-100';

export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx(inputCls, className)} {...p} />;
}

export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={clsx(inputCls, 'appearance-none bg-[url(data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2216%22%20height=%2216%22%20fill=%22none%22%20stroke=%22%2366746c%22%20stroke-width=%222%22><path%20d=%22m4%206%204%204%204-4%22/></svg>)] bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10', className)} {...p}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx(inputCls, 'h-auto min-h-20 py-3', className)} {...p} />;
}

/** Pill-style segmented control (Income / Expense, filters…) */
export function Segmented<T extends string>({ value, onChange, options, className }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string;
}) {
  return (
    <div className={clsx('flex rounded-full bg-black/[0.04] p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={clsx(
            'flex-1 rounded-full px-3 py-2 text-sm font-semibold transition',
            value === o.value ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition',
        active ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-ink hover:border-brand-300',
      )}
    >
      {children}
    </button>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'green' | 'red' | 'gold' | 'blue'; children: ReactNode }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
        tone === 'neutral' && 'bg-black/5 text-muted',
        tone === 'green' && 'bg-brand-50 text-brand-700',
        tone === 'red' && 'bg-red-50 text-expense',
        tone === 'gold' && 'bg-gold-100 text-gold-700',
        tone === 'blue' && 'bg-sky-50 text-sky-700',
      )}
    >
      {children}
    </span>
  );
}

const avatarTones = ['bg-brand-100 text-brand-800', 'bg-gold-100 text-gold-700', 'bg-sky-100 text-sky-800', 'bg-rose-100 text-rose-800', 'bg-violet-100 text-violet-800'];
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const tone = avatarTones[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % avatarTones.length];
  return (
    <span className={clsx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', tone)} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials(name) || '?'}
    </span>
  );
}

export function IconTile({ children, tone = 'green' }: { children: ReactNode; tone?: 'green' | 'red' | 'gold' | 'neutral' }) {
  return (
    <span
      className={clsx(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-2xl',
        tone === 'green' && 'bg-brand-50 text-brand-700',
        tone === 'red' && 'bg-red-50 text-expense',
        tone === 'gold' && 'bg-gold-100 text-gold-700',
        tone === 'neutral' && 'bg-black/5 text-muted',
      )}
    >
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={clsx('flex justify-center py-16', className)}>
      <Loader2 className="size-6 animate-spin text-brand-500" />
    </div>
  );
}

export function EmptyState({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-3xl bg-brand-50 text-brand-600">{icon}</span>
      <p className="max-w-xs text-[15px] text-muted">{title}</p>
      {action}
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <Card className="m-4 p-5 text-center">
      <p className="font-semibold">{t('common.error')}</p>
      <p className="mt-1 text-sm text-muted">{error instanceof Error ? error.message : String(error)}</p>
      {onRetry && <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>{t('common.retry')}</Button>}
    </Card>
  );
}

/** Page header: large title on mobile, with optional back button and actions. */
export function PageHeader({ title, subtitle, back, actions }: { title: ReactNode; subtitle?: ReactNode; back?: boolean; actions?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="flex items-end justify-between gap-3 px-5 pb-4 pt-6 md:px-0 md:pt-8">
      <div className="min-w-0">
        {back && (
          <button onClick={() => nav(-1)} className="-ml-2 mb-2 flex items-center gap-0.5 rounded-full px-2 py-1 text-sm font-medium text-brand-700 hover:bg-brand-50">
            <ChevronLeft className="size-4" />
          </button>
        )}
        <h1 className="truncate text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </header>
  );
}

export function MonthSwitcher({ value, onChange }: { value: { year: number; month: number }; onChange: (v: { year: number; month: number }) => void }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-white p-1 shadow-[var(--shadow-card)] ring-1 ring-line/70">
      <button className="rounded-full p-1.5 text-muted hover:bg-black/5 hover:text-ink" onClick={() => onChange(shiftYm(value, -1))} aria-label="Previous month">
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-28 text-center text-sm font-semibold capitalize">{monthName(value.year, value.month)}</span>
      <button className="rounded-full p-1.5 text-muted hover:bg-black/5 hover:text-ink" onClick={() => onChange(shiftYm(value, 1))} aria-label="Next month">
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}

/** Bottom sheet on mobile, centered dialog on desktop. */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
      <div className="animate-fade absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-sheet relative flex max-h-[92dvh] w-full flex-col rounded-t-[28px] bg-white md:max-w-lg md:rounded-[28px]">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-black/10 md:hidden" />
        <div className="flex items-center justify-between px-5 pb-2 pt-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-full bg-black/5 p-2 text-muted hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="pb-safe border-t border-line px-5 pt-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Stat({ label, value, tone, icon }: { label: string; value: ReactNode; tone?: 'income' | 'expense'; icon?: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted">{icon}{label}</p>
      <p className={clsx('tabular mt-1 truncate text-lg font-bold', tone === 'income' && 'text-income', tone === 'expense' && 'text-expense')}>{value}</p>
    </div>
  );
}
