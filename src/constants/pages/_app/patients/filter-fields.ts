import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { TFunction } from 'i18next';

export function getPatientFilterFields(
  t: TFunction
): FilterFieldDefinition[] {
  return [
    {
      id: 'fullName',
      label: t('patients.columns.name'),
      type: 'string'
    },
    {
      id: 'phone',
      label: t('patients.columns.phone'),
      type: 'string'
    },
    {
      id: 'email',
      label: t('patients.columns.email'),
      type: 'string'
    },
    {
      id: 'gender',
      label: t('patients.columns.gender'),
      type: 'enum',
      options: [
        { label: t('patients.gender.male'), value: 'male' },
        { label: t('patients.gender.female'), value: 'female' },
        { label: t('patients.gender.other'), value: 'other' }
      ]
    },
    {
      id: 'isActive',
      label: t('patients.columns.isActive'),
      type: 'boolean'
    },
    {
      id: 'totalPaid',
      label: t('patients.columns.totalPaid'),
      type: 'number'
    },
    {
      id: 'totalUnpaid',
      label: t('patients.columns.totalUnpaid'),
      type: 'number'
    },
    {
      id: 'totalInvoiced',
      label: t('patients.columns.totalAmount'),
      type: 'number'
    }
  ];
}
