import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { TFunction } from 'i18next';

export function getFamilyFilterFields(t: TFunction): FilterFieldDefinition[] {
  return [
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
  ];
}
