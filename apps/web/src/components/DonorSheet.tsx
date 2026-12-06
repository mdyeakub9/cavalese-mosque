import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, ApiError, type Donor } from '../lib/api';
import { currentYm, parseCents } from '../lib/format';
import { useGroups } from '../lib/queries';
import { Button, Field, Input, Segmented, Select, Sheet, Textarea } from './ui';

export function DonorSheet({ open, donor, onClose, onSaved }: {
  open: boolean; donor?: Partial<Donor> | null; onClose: () => void; onSaved?: (d: Donor) => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onClose={onClose} title={donor?.id ? t('donors.edit') : t('donors.add')}>
      {open && <DonorForm donor={donor ?? undefined} onDone={(d) => { onSaved?.(d); onClose(); }} />}
    </Sheet>
  );
}

function DonorForm({ donor, onDone }: { donor?: Partial<Donor>; onDone: (d: Donor) => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const groups = useGroups().data ?? [];
  const now = currentYm();
  const [name, setName] = useState(donor?.name ?? '');
  const [phone, setPhone] = useState(donor?.phone ?? '');
  const [email, setEmail] = useState(donor?.email ?? '');
  const [groupId, setGroupId] = useState<number | null>(donor?.groupId ?? null);
  const [type, setType] = useState<'MONTHLY' | 'ONE_TIME'>(donor?.type ?? 'MONTHLY');
  const [amount, setAmount] = useState(donor?.monthlyAmountCents ? String(donor.monthlyAmountCents / 100) : '');
  const [startMonth, setStartMonth] = useState(donor?.startMonth?.slice(0, 7) ?? `${now.year}-${String(now.month).padStart(2, '0')}`);
  const [active, setActive] = useState(donor?.active ?? true);
  const [note, setNote] = useState(donor?.note ?? '');
  const [error, setError] = useState('');

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name, phone: phone || null, email: email || null, groupId, type, active, note: note || null,
        monthlyAmountCents: type === 'MONTHLY' ? parseCents(amount) : null,
        startMonth: type === 'MONTHLY' ? startMonth : null,
      };
      return donor?.id ? api.patch<Donor>(`/donors/${donor.id}`, body) : api.post<Donor>('/donors', body);
    },
    onSuccess: (d) => {
      ['donors', 'donor', 'unpaid', 'dashboard', 'groups'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      onDone(d);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : String(e)),
  });

  return (
    <form className="space-y-4 pb-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <Field label={t('donors.name')}>
        <Input value={name} onChange={(e) => setName(e.target.value)} required autoFocus={!donor?.id} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('donors.phone')} hint={t('common.optional')}>
          <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+39…" />
        </Field>
        <Field label={t('donors.group')}>
          <Select value={groupId ?? ''} onChange={(e) => setGroupId(Number(e.target.value) || null)}>
            <option value="">{t('donors.noGroup')}</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        </Field>
      </div>
      <Field label={t('donors.type')}>
        <Segmented value={type} onChange={setType} options={[{ value: 'MONTHLY', label: t('donorType.MONTHLY') }, { value: 'ONE_TIME', label: t('donorType.ONE_TIME') }]} />
      </Field>
      {type === 'MONTHLY' && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-brand-50/60 p-3">
          <Field label={t('donors.monthlyAmount')}>
            <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="20" required />
          </Field>
          <Field label={t('donors.startMonth')}>
            <Input type="month" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} required />
          </Field>
        </div>
      )}
      <Field label={t('donors.email')} hint={t('common.optional')}>
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={t('donors.note')} hint={t('common.optional')}>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {donor?.id && (
        <label className="flex items-center justify-between rounded-2xl border border-line px-4 py-3">
          <span className="text-sm font-medium">{t('common.active')}</span>
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-5 accent-brand-700" />
        </label>
      )}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-expense">{error}</p>}
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>{t('common.save')}</Button>
    </form>
  );
}
