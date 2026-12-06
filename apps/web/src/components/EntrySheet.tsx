import { useMutation, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { Check, Search, Trash2, UserRound, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, ApiError, type Kind, type Method, type Transaction } from '../lib/api';
import { money, monthName, parseCents, todayIso } from '../lib/format';
import { MONEY_KEYS, useAllDonors, useCategories, useFunds } from '../lib/queries';
import { Avatar, Badge, Button, Chip, Field, Input, Segmented, Select, Sheet } from './ui';

type Opts = { kind?: Kind; donorId?: number; edit?: Transaction };

export function EntrySheet({ opts, onClose }: { opts: Opts | null; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet
      open={!!opts}
      onClose={onClose}
      title={opts?.edit ? t('entries.editEntry') : t('nav.add')}
    >
      {opts && <EntryForm key={opts.edit?.id ?? `new-${opts.kind}-${opts.donorId}`} opts={opts} onDone={onClose} />}
    </Sheet>
  );
}

function EntryForm({ opts, onDone }: { opts: Opts; onDone: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const edit = opts.edit;
  const categories = useCategories().data ?? [];
  const funds = (useFunds().data ?? []).filter((f) => f.active);
  const donors = useAllDonors().data ?? [];

  const [kind, setKind] = useState<Kind>(edit?.kind ?? opts.kind ?? 'INCOME');
  const [amount, setAmount] = useState(edit ? String(edit.amountCents / 100).replace('.', ',') : '');
  const [categoryId, setCategoryId] = useState<number | null>(edit?.categoryId ?? null);
  const [donorId, setDonorId] = useState<number | null>(edit?.donorId ?? opts.donorId ?? null);
  const [date, setDate] = useState(edit?.date.slice(0, 10) ?? todayIso());
  const [method, setMethod] = useState<Method>(edit?.method ?? 'CASH');
  const [fundId, setFundId] = useState<number | null>(edit?.fundId ?? null);
  const [note, setNote] = useState(edit?.note ?? '');
  const [applyToDues, setApplyToDues] = useState(edit ? edit.allocations.length > 0 : true);
  const [error, setError] = useState('');

  const cats = categories.filter((c) => c.kind === kind && (c.active || c.id === categoryId));
  const donor = donors.find((d) => d.id === donorId) ?? (edit?.donor && edit.donor.id === donorId ? { ...edit.donor, monthlyAmountCents: null } : null);
  const isMonthlyDonor = donor?.type === 'MONTHLY';

  // Pick a sensible default category: "Monthly chanda" for monthly donors, otherwise the first one.
  useEffect(() => {
    if (categoryId && cats.some((c) => c.id === categoryId)) return;
    const preferred = kind === 'INCOME' && isMonthlyDonor ? cats.find((c) => /monthly|chanda/i.test(c.name)) : undefined;
    setCategoryId((preferred ?? cats[0])?.id ?? null);
  }, [kind, cats.length, isMonthlyDonor]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!fundId && funds.length) setFundId(funds[0]!.id);
  }, [funds.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const cents = parseCents(amount);
  const invalidate = () => MONEY_KEYS.forEach((k) => qc.invalidateQueries({ queryKey: k }));

  const save = useMutation({
    mutationFn: () => {
      const body = {
        kind, amountCents: cents!, date, categoryId: categoryId!, method, note: note || null,
        fundId, donorId: kind === 'INCOME' ? donorId : null,
        ...(kind === 'INCOME' && isMonthlyDonor ? { applyToDues } : {}),
      };
      return edit ? api.patch(`/transactions/${edit.id}`, body) : api.post('/transactions', body);
    },
    onSuccess: () => { invalidate(); onDone(); },
    onError: (e) => setError(e instanceof ApiError ? e.message : String(e)),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/transactions/${edit!.id}`),
    onSuccess: () => { invalidate(); onDone(); },
    onError: (e) => setError(e instanceof ApiError ? e.message : String(e)),
  });

  const canSave = !!cents && !!categoryId && !!date;

  return (
    <form
      className="space-y-5 pb-2"
      onSubmit={(e) => { e.preventDefault(); if (canSave) save.mutate(); }}
    >
      <Segmented
        value={kind}
        onChange={(k) => { setKind(k); setCategoryId(null); }}
        options={[{ value: 'INCOME', label: t('kind.INCOME') }, { value: 'EXPENSE', label: t('kind.EXPENSE') }]}
      />

      {/* Big amount, inspired by the large centered amount entry of modern money apps */}
      <div className="flex flex-col items-center pt-2">
        <div className={clsx('flex items-baseline justify-center gap-1 font-bold tracking-tight', kind === 'INCOME' ? 'text-income' : 'text-expense')}>
          <span className="text-3xl opacity-70">€</span>
          <input
            autoFocus={!edit}
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
            className="tabular bg-transparent text-left text-[52px] leading-none outline-none placeholder:text-black/15"
            style={{ fontSize: amount.length > 7 ? 40 : 52, width: `${Math.max(1, amount.length) * 0.62 + 0.2}em` }}
            aria-label={t('entries.amount')}
          />
        </div>
        {isMonthlyDonor && donor?.monthlyAmountCents ? (
          <div className="mt-3 flex gap-2">
            {[1, 2, 3, 6, 12].map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => setAmount(String((donor.monthlyAmountCents! * n) / 100).replace('.', ','))}
                className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
              >
                {n}×
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {kind === 'INCOME' && (
        <DonorPicker donors={donors} value={donorId} onChange={setDonorId} />
      )}

      <Field label={t('entries.category')}>
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <Chip key={c.id} active={categoryId === c.id} onClick={() => setCategoryId(c.id)}>{c.name}</Chip>
          ))}
        </div>
      </Field>

      {kind === 'INCOME' && isMonthlyDonor && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-brand-50/60 px-4 py-3">
          <span className="text-sm font-medium text-brand-900">{t('entries.applyToDues')}</span>
          <input type="checkbox" checked={applyToDues} onChange={(e) => setApplyToDues(e.target.checked)} className="size-5 accent-brand-700" />
        </label>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label={t('entries.date')}>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        {funds.length > 1 ? (
          <Field label={t('entries.fund')}>
            <Select value={fundId ?? ''} onChange={(e) => setFundId(Number(e.target.value) || null)}>
              {funds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Select>
          </Field>
        ) : (
          <Field label={t('entries.method')}>
            <Select value={method} onChange={(e) => setMethod(e.target.value as Method)}>
              {(['CASH', 'BANK', 'CARD', 'OTHER'] as const).map((m) => <option key={m} value={m}>{t(`method.${m}`)}</option>)}
            </Select>
          </Field>
        )}
      </div>

      {funds.length > 1 && (
        <Field label={t('entries.method')}>
          <Segmented
            value={method}
            onChange={setMethod}
            options={(['CASH', 'BANK', 'CARD', 'OTHER'] as const).map((m) => ({ value: m, label: t(`method.${m}`) }))}
          />
        </Field>
      )}

      <Field label={t('entries.note')} hint={t('common.optional')}>
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('entries.notePlaceholder')} maxLength={500} />
      </Field>

      {edit && edit.allocations.length > 0 && (
        <p className="text-xs text-muted">
          {t('entries.appliedTo', { months: edit.allocations.map((a) => monthName(a.due.year, a.due.month, 'short')).join(', ') })}
        </p>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-expense">{error}</p>}

      <div className="flex gap-3 pt-1">
        {edit && (
          <Button
            type="button"
            variant="danger"
            size="lg"
            loading={remove.isPending}
            onClick={() => confirm(t('entries.confirmDelete')) && remove.mutate()}
            icon={<Trash2 className="size-5" />}
            aria-label={t('common.delete')}
          />
        )}
        <Button type="submit" size="lg" className="flex-1" disabled={!canSave} loading={save.isPending} icon={<Check className="size-5" />}>
          {t('common.save')}{cents ? ` · ${money(cents)}` : ''}
        </Button>
      </div>
    </form>
  );
}

function DonorPicker({ donors, value, onChange }: {
  donors: { id: number; name: string; type: string; phone: string | null; group: { name: string } | null }[];
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const selected = donors.find((d) => d.id === value);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return donors.filter((d) => !s || d.name.toLowerCase().includes(s) || d.phone?.includes(s)).slice(0, 50);
  }, [donors, q]);

  if (!open) {
    return (
      <Field label={t('entries.donor')} hint={t('common.optional')}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-14 w-full items-center gap-3 rounded-2xl border border-line bg-white px-3 text-left transition hover:border-brand-300"
        >
          {selected ? <Avatar name={selected.name} size={34} /> : <span className="flex size-[34px] items-center justify-center rounded-full bg-black/5 text-muted"><UserRound className="size-4" /></span>}
          <span className={clsx('flex-1 truncate', !selected && 'text-muted')}>{selected?.name ?? t('entries.noDonor')}</span>
          {selected?.type === 'MONTHLY' && <Badge tone="green">{t('donorType.MONTHLY')}</Badge>}
          {selected && (
            <span role="button" onClick={(e) => { e.stopPropagation(); onChange(null); }} className="rounded-full p-1 text-muted hover:bg-black/5">
              <X className="size-4" />
            </span>
          )}
        </button>
      </Field>
    );
  }
  return (
    <div className="rounded-2xl border border-brand-300 bg-white ring-4 ring-brand-100">
      <div className="flex items-center gap-2 border-b border-line px-3">
        <Search className="size-4 text-muted" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('entries.chooseDonor')} className="h-12 flex-1 bg-transparent outline-none" />
        <button type="button" onClick={() => setOpen(false)} className="rounded-full p-1 text-muted hover:bg-black/5"><X className="size-4" /></button>
      </div>
      <ul className="max-h-60 overflow-y-auto py-1">
        <li>
          <button type="button" onClick={() => { onChange(null); setOpen(false); }} className="w-full px-4 py-2.5 text-left text-sm text-muted hover:bg-black/[0.03]">
            {t('entries.noDonor')}
          </button>
        </li>
        {filtered.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => { onChange(d.id); setOpen(false); setQ(''); }}
              className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-black/[0.03]"
            >
              <Avatar name={d.name} size={32} />
              <span className="flex-1 truncate text-[15px]">{d.name}</span>
              {d.group && <span className="text-xs text-muted">{d.group.name}</span>}
              {d.type === 'MONTHLY' && <Badge tone="green">{t('donorType.MONTHLY')}</Badge>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
