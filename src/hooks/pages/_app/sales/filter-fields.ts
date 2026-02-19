import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';

export function useInvoiceFilterFields(): FilterFieldDefinition[] {
  const { t } = useTranslation();

  return useMemo<FilterFieldDefinition[]>(
    () => [
      {
        id: 'invoiceNumber',
        label: t('sales.table.columns.invoiceNumber'),
        type: 'string'
      },
      {
        id: 'title',
        label: t('sales.table.columns.title'),
        type: 'string'
      },
      {
        id: 'status',
        label: t('sales.table.columns.status'),
        type: 'enum',
        options: [
          { label: t('sales.table.status.draft'), value: 'draft' },
          { label: t('sales.table.status.pending'), value: 'pending' },
          { label: t('sales.table.status.partial'), value: 'partial' },
          { label: t('sales.table.status.paid'), value: 'paid' },
          { label: t('sales.table.status.overdue'), value: 'overdue' },
          { label: t('sales.table.status.cancelled'), value: 'cancelled' }
        ]
      },
      {
        id: 'totalAmount',
        label: t('sales.table.columns.totalAmount'),
        type: 'number'
      },
      {
        id: 'balance',
        label: t('sales.table.columns.balance'),
        type: 'number'
      },
      {
        id: 'patientName',
        label: t('sales.table.columns.patientName'),
        type: 'string'
      }
    ],
    [t]
  );
}
