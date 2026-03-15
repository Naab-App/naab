import { useMemo } from 'react';
import type { DentistEarning } from '@/api/treasury/types';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { formatCurrency } from '@/utils/common/currency';

interface UseDentistEarningsColumnsOptions {
  translationPrefix: string;
  earningsAlign?: 'start' | 'end';
}

export function useDentistEarningsColumns(
  options: UseDentistEarningsColumnsOptions
) {
  const { t } = useTranslation();
  const { translationPrefix: prefix, earningsAlign = 'end' } = options;

  return useMemo<ColumnDef<DentistEarning>[]>(
    () => [
      {
        accessorKey: 'dentistName',
        header: t(`${prefix}.columns.name`),
        size: 200,
        meta: DATA_TABLE_SKELETONS.text(['64%']),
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
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.number()
        },
        cell: (info) => (
          <span className="text-text-secondary">
            {info.getValue<number>()}%
          </span>
        )
      },
      {
        accessorKey: 'procedureCount',
        header: t(`${prefix}.columns.procedures`),
        size: 120,
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.number()
        },
        cell: (info) => (
          <span className="text-text-secondary">{info.getValue<number>()}</span>
        )
      },
      {
        accessorKey: 'totalEarnings',
        header: t(`${prefix}.columns.earnings`),
        size: 150,
        meta: {
          align: earningsAlign,
          ...DATA_TABLE_SKELETONS.currency()
        },
        cell: (info) => (
          <span className="font-medium text-success">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      }
    ],
    [t, prefix, earningsAlign]
  );
}
