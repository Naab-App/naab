import { useMemo } from 'react';
import type { RecentTransaction } from '@/lib/convex/data/treasury';
import type { CellContext, ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';

interface RecentTransactionsColumnsPropsHook {
  translationPrefix: string;
  dateAlign?: 'start' | 'end';
}

const CURRENCY_COLUMNS = [
  {
    key: 'totalAmount',
    column: 'total',
    className: 'font-medium text-text-primary'
  },
  {
    key: 'clinicShare',
    column: 'clinic',
    className: 'font-medium text-success'
  },
  { key: 'dentistShare', column: 'dentist', className: 'text-text-secondary' }
] as const;

function currencyCell(className: string) {
  function CurrencyCell(info: CellContext<RecentTransaction, string>) {
    return (
      <span className={className}>
        {formatCurrency(parseNumeric(info.getValue()))}
      </span>
    );
  }

  return CurrencyCell;
}

export function useRecentTransactionsColumns(
  props: RecentTransactionsColumnsPropsHook
) {
  const { t, i18n } = useTranslation();
  const { translationPrefix: prefix, dateAlign = 'end' } = props;

  return useMemo<ColumnDef<RecentTransaction>[]>(
    () => [
      {
        accessorKey: 'invoiceNumber',
        header: t(`${prefix}.columns.invoice`),
        size: 150,
        meta: { filterType: 'string' },
        cell: ({ row: { original: tx } }) => (
          <div className="flex flex-col min-w-0">
            <TruncateText className="font-medium text-text-primary">
              {formatInvoiceDisplayId(String(tx.invoiceNumber))}
            </TruncateText>
            <TruncateText className="text-xs text-text-secondary">
              {tx.patientName}
            </TruncateText>
          </div>
        )
      },
      ...CURRENCY_COLUMNS.map(({ key, column, className }) => ({
        accessorKey: key,
        header: t(`${prefix}.columns.${column}`),
        size: 120,
        meta: { align: 'center' as const, filterType: 'number' as const },
        cell: currencyCell(className)
      })),
      {
        accessorKey: 'receivedAt',
        header: t(`${prefix}.columns.date`),
        size: 150,
        meta: { align: dateAlign, filterType: 'date' },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      }
    ],
    [t, i18n.language, prefix, dateAlign]
  );
}
