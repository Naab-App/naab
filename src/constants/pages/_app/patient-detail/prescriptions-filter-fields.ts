import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { TFunction } from 'i18next';

export function getPrescriptionFilterFields(
  t: TFunction
): FilterFieldDefinition[] {
  return [
    {
      id: 'clinicalDiagnosis',
      label: t('patientDetail.prescriptions.columns.clinicalDiagnosis'),
      type: 'string'
    },
    {
      id: 'status',
      label: t('patientDetail.prescriptions.columns.status'),
      type: 'enum',
      options: [
        {
          label: t('patientDetail.prescriptions.status.active'),
          value: 'active'
        },
        {
          label: t('patientDetail.prescriptions.status.cancelled'),
          value: 'cancelled'
        }
      ]
    },
    {
      id: 'createdAt',
      label: t('patientDetail.prescriptions.columns.date'),
      type: 'string'
    }
  ];
}
