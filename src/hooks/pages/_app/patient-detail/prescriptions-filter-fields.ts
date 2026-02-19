import { useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';

export function usePrescriptionFilterFields(): FilterFieldDefinition[] {
  const { t } = useTranslation();

  return useMemo<FilterFieldDefinition[]>(
    () => [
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
            label: t('patientDetail.prescriptions.status.completed'),
            value: 'completed'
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
    ],
    [t]
  );
}
