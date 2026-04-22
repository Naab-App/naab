import { useMemo } from 'react';
import type { RecentTransaction } from '@/lib/domain-types/treasury';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

interface UseRecentTransactionsColumnsOptions {
  translationPrefix: string;
  dateAlign?: 'start' | 'end';
}

export function useRecentTransactionsColumns(
  options: UseRecentTransactionsColumnsOptions
) {
  const { t, i18n } = useTranslation();
  const { translationPrefix: prefix, dateAlign = 'end' } = options;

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
                {transaction.invoiceNumber}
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
            {formatCurrency(info.getValue<number>())}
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
            {formatCurrency(info.getValue<number>())}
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
            {formatCurrency(info.getValue<number>())}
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
