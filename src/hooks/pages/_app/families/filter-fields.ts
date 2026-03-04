import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';

export function useFamilyFilterFields(): FilterFieldDefinition[] {
  const { t } = useTranslation();

  return useMemo<FilterFieldDefinition[]>(
    () => [
      {
        id: 'name',
        label: t('families.columns.name'),
        type: 'string'
      },
      {
        id: 'headPatientName',
        label: t('families.columns.headPatient'),
        type: 'string'
      },
      {
        id: 'memberCount',
        label: t('families.columns.memberCount'),
        type: 'number'
      }
    ],
    [t]
  );
}
