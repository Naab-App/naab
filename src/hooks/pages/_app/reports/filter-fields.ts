import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';

export function useReportFilterFields(): FilterFieldDefinition[] {
  const { t } = useTranslation();

  return useMemo<FilterFieldDefinition[]>(
    () => [
      {
        id: 'entityType',
        label: t('reports.columns.entityType'),
        type: 'enum',
        options: [
          { label: t('reports.entityType.payments'), value: 'payments' },
          { label: t('reports.entityType.invoices'), value: 'invoices' }
        ]
      },
      {
        id: 'format',
        label: t('reports.columns.format'),
        type: 'enum',
        options: [
          { label: t('reports.format.csv'), value: 'csv' },
          { label: t('reports.format.xlsx'), value: 'xlsx' }
        ]
      },
      {
        id: 'status',
        label: t('reports.columns.status'),
        type: 'enum',
        options: [
          { label: t('reports.status.pending'), value: 'pending' },
          { label: t('reports.status.processing'), value: 'processing' },
          { label: t('reports.status.completed'), value: 'completed' },
          { label: t('reports.status.failed'), value: 'failed' },
          { label: t('reports.status.cancelled'), value: 'cancelled' }
        ]
      },
      {
        id: 'createdByName',
        label: t('reports.columns.createdBy'),
        type: 'string'
      }
    ],
    [t]
  );
}
