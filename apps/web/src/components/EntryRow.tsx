import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Transaction } from '../lib/api';
import { money, shortDate } from '../lib/format';
import { IconTile } from './ui';

type Row = Pick<Transaction, 'id' | 'kind' | 'amountCents' | 'date' | 'note' | 'method'> & {
  category: { name: string };
  donor: { name: string } | null;
};

export function EntryRow({ tx, onClick }: { tx: Row; onClick?: () => void }) {
  const { t } = useTranslation();
  const income = tx.kind === 'INCOME';
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition enabled:hover:bg-black/[0.02] enabled:active:bg-black/[0.04]"
    >
      <IconTile tone={income ? 'green' : 'red'}>
        {income ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
      </IconTile>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold">{tx.donor?.name ?? tx.category.name}</p>
        <p className="truncate text-[13px] text-muted">
          {tx.donor ? `${tx.category.name} · ` : ''}{t(`method.${tx.method}`)}{tx.note ? ` · ${tx.note}` : ''}
        </p>
      </div>
      <div className="text-right">
        <p className={`tabular text-[15px] font-semibold ${income ? 'text-income' : 'text-ink'}`}>
          {income ? '+' : '−'}{money(tx.amountCents).replace('−', '')}
        </p>
        <p className="text-xs text-muted">{shortDate(tx.date)}</p>
      </div>
    </button>
  );
}
