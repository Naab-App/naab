import { useMemo } from 'react';
import type { RecentTransaction } from '@/lib/convex/data/treasury';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';

interface RecentTransactionsColumnsPropsHook {
  translationPrefix: string;
  dateAlign?: 'start' | 'end';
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
        cell: (info) => {
          const transaction = info.row.original;

          return (
            <div className="flex flex-col min-w-0">
              <TruncateText className="font-medium text-text-primary">
                {formatInvoiceDisplayId(String(transaction.invoiceNumber))}
              </TruncateText>
              <TruncateText className="text-xs text-text-secondary">
                {transaction.patientName}
              </TruncateText>
            </div>
          );
        }
      },
      {
        accessorKey: 'totalAmount',
        header: t(`${prefix}.columns.total`),
        size: 120,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="font-medium text-text-primary">
            {formatCurrency(parseNumeric(info.getValue<string>()))}
          </span>
        )
      },
      {
        accessorKey: 'clinicShare',
        header: t(`${prefix}.columns.clinic`),
        size: 120,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="font-medium text-success">
            {formatCurrency(parseNumeric(info.getValue<string>()))}
          </span>
        )
      },
      {
        accessorKey: 'dentistShare',
        header: t(`${prefix}.columns.dentist`),
        size: 120,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-text-secondary">
            {formatCurrency(parseNumeric(info.getValue<string>()))}
          </span>
        )
      },
      {
        accessorKey: 'receivedAt',
        header: t(`${prefix}.columns.date`),
        size: 150,
        meta: { align: dateAlign },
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
