import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';

export function useAllergyFilterFields(): FilterFieldDefinition[] {
  const { t } = useTranslation();

  return useMemo<FilterFieldDefinition[]>(
    () => [
      {
        id: 'name',
        label: t('allergies.columns.name'),
        type: 'string'
      },
      {
        id: 'dangerLevel',
        label: t('allergies.columns.dangerLevel'),
        type: 'enum',
        options: [
          { label: t('allergies.dangerLevel.danger'), value: 'danger' },
          { label: t('allergies.dangerLevel.normal'), value: 'normal' }
        ]
      },
      {
        id: 'description',
        label: t('allergies.columns.description'),
        type: 'string'
      }
    ],
    [t]
  );
}
