import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';

export function useBranchFilterFields(): FilterFieldDefinition[] {
  const { t } = useTranslation();

  return useMemo<FilterFieldDefinition[]>(
    () => [
      {
        id: 'name',
        label: t('branches.columns.name'),
        type: 'string'
      },
      {
        id: 'code',
        label: t('branches.columns.code'),
        type: 'string'
      },
      {
        id: 'phone',
        label: t('branches.columns.phone'),
        type: 'string'
      },
      {
        id: 'email',
        label: t('branches.columns.email'),
        type: 'string'
      },
      {
        id: 'address',
        label: t('branches.columns.address'),
        type: 'string'
      },
      {
        id: 'city',
        label: t('branches.columns.city'),
        type: 'string'
      },
      {
        id: 'isActive',
        label: t('branches.columns.status'),
        type: 'boolean'
      },
      {
        id: 'isMain',
        label: t('branches.columns.isMain'),
        type: 'boolean'
      },
      {
        id: 'createdAt',
        label: t('branches.columns.createdAt'),
        type: 'date'
      }
    ],
    [t]
  );
}
