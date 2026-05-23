import { useMemo } from 'react';
import type { DentistEarning } from '@/lib/convex/data/treasury';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

interface DentistEarningsColumnsPropsHook {
  translationPrefix: string;
  earningsAlign?: 'start' | 'end';
}
const numberCenterMeta = {
  align: 'center' as const,
  filterType: 'number' as const
};

export function useDentistEarningsColumns(
  props: DentistEarningsColumnsPropsHook
) {
  const { t } = useTranslation();
  const { translationPrefix: prefix, earningsAlign = 'end' } = props;

  return useMemo<ColumnDef<DentistEarning>[]>(
    () => [
      {
        accessorKey: 'dentistName',
        header: t(`${prefix}.columns.name`),
        size: 200,
        meta: { filterType: 'string' },
        cell: (info) => (
          <TruncateText className="font-medium text-text-primary">
            {info.getValue<string>()}
          </TruncateText>
        )
      },
      {
        accessorKey: 'commissionRate',
        header: t(`${prefix}.columns.rate`),
        size: 100,
        meta: numberCenterMeta,
        cell: (info) => <span className="text-text-secondary">{info.getValue<number>()}%</span>
      },
      {
        accessorKey: 'procedureCount',
        header: t(`${prefix}.columns.procedures`),
        size: 120,
        meta: numberCenterMeta,
        cell: (info) => <span className="text-text-secondary">{info.getValue<number>()}</span>
      },
      {
        accessorKey: 'totalEarnings',
        header: t(`${prefix}.columns.earnings`),
        size: 150,
        meta: { align: earningsAlign, filterType: 'number' },
        cell: (info) => (
          <span className="font-medium text-success">
            {formatCurrency(parseNumeric(info.getValue<string>()))}
          </span>
        )
      }
    ],
    [t, prefix, earningsAlign]
  );
}
