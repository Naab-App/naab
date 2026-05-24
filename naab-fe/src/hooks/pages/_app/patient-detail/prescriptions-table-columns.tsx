import type { PrescriptionResponse } from '@/lib/convex/data/prescriptions';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge, type BadgeProps } from '@/components/ui/badge';

/** Matches `buildPrescriptionReadModel` status values and list filter validator. */
export const PATIENT_PRESCRIPTION_TABLE_STATUSES = [
  'active',
  'cancelled'
] as const;

export type PatientPrescriptionTableStatus =
  (typeof PATIENT_PRESCRIPTION_TABLE_STATUSES)[number];

const prescriptionStatusBadgeVariants: Record<
  PatientPrescriptionTableStatus,
  BadgeProps['variant']
> = {
  active: 'default',
  cancelled: 'destructive'
};

function isPatientPrescriptionTableStatus(
  status: string
): status is PatientPrescriptionTableStatus {
  return (PATIENT_PRESCRIPTION_TABLE_STATUSES as readonly string[]).includes(
    status
  );
}

export function buildPrescriptionColumns(
  t: TFunction
): ColumnDef<PrescriptionResponse, unknown>[] {
  return [
    {
      accessorKey: 'clinicalDiagnosis',
      header: t('patientDetail.prescriptions.columns.clinicalDiagnosis'),
      meta: { filterType: 'string' },
      cell: ({ row }) => {
        const diagnosis = row.original.clinicalDiagnosis;
        if (!diagnosis) return '\u2014';

        return (
          <TruncateText className="text-text-primary">
            {diagnosis}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'medicationCount',
      header: t('patientDetail.prescriptions.columns.medications'),
      meta: { filterable: false },
      cell: ({ row }) => {
        return t('patientDetail.prescriptions.medicationCount', {
          count: row.original.medicationCount
        });
      }
    },
    {
      accessorKey: 'dentistName',
      header: t('patientDetail.prescriptions.columns.dentist'),
      meta: { filterable: false },
      cell: ({ row }) => (
        <TruncateText className="text-text-primary">
          {row.original.dentistName ?? '\u2014'}
        </TruncateText>
      )
    },
    {
      accessorKey: 'status',
      header: t('patientDetail.prescriptions.columns.status'),
      meta: {
        filterType: 'enum',
        filterOptions: PATIENT_PRESCRIPTION_TABLE_STATUSES.map((value) => ({
          label: t(`patientDetail.prescriptions.status.${value}`),
          value
        }))
      },
      cell: ({ row }) => {
        const status = row.original.status;
        const badgeVariant = isPatientPrescriptionTableStatus(status)
          ? prescriptionStatusBadgeVariants[status]
          : 'outline';

        return (
          <Badge variant={badgeVariant}>
            {t(`patientDetail.prescriptions.status.${status}`)}
          </Badge>
        );
      }
    },
    {
      accessorKey: 'createdAt',
      header: t('patientDetail.prescriptions.columns.date'),
      meta: { filterType: 'date' },
      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);

        return date.toLocaleDateString();
      }
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      meta: { actionsWidth: 120 }
    }
  ];
}
