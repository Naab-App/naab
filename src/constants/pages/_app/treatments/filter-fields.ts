import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { TFunction } from 'i18next';

export function getTreatmentFilterFields(
  t: TFunction
): FilterFieldDefinition[] {
  return [
    {
      id: 'name',
      label: t('treatments.columns.name'),
      type: 'string'
    },
    {
      id: 'code',
      label: t('treatments.columns.code'),
      type: 'string'
    },
    {
      id: 'description',
      label: t('treatments.columns.description'),
      type: 'string'
    },
    {
      id: 'isActive',
      label: t('treatments.columns.status'),
      type: 'boolean'
    },
    {
      id: 'price',
      label: t('treatments.columns.price'),
      type: 'number'
    },
    {
      id: 'sortOrder',
      label: t('treatments.columns.sortOrder'),
      type: 'number'
    },
    {
      id: 'createdAt',
      label: t('common.dataTable.columns.createdAt'),
      type: 'date'
    }
  ];
}
