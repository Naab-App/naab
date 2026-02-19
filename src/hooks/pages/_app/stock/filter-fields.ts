import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';

export function useStockFilterFields(): FilterFieldDefinition[] {
  const { t } = useTranslation();

  return useMemo<FilterFieldDefinition[]>(
    () => [
      {
        id: 'name',
        label: t('stock.columns.name'),
        type: 'string'
      },
      {
        id: 'category',
        label: t('stock.columns.category'),
        type: 'string'
      },
      {
        id: 'sku',
        label: t('stock.columns.sku'),
        type: 'string'
      },
      {
        id: 'vendor',
        label: t('stock.columns.vendor'),
        type: 'string'
      },
      {
        id: 'assetValue',
        label: t('stock.columns.assetValue'),
        type: 'number'
      },
      {
        id: 'createdAt',
        label: t('common.dataTable.columns.createdAt'),
        type: 'date'
      }
    ],
    [t]
  );
}
