import type { PatientGender } from '@naab/shared/clinical';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { TruncateText } from '@/components/common/truncate-text';

export interface PatientRow {
  id: string;
  name: string;
  phone: string | null;
  gender: PatientGender | null;
}

export function buildAllPatientsTableColumns(
  t: TFunction
): ColumnDef<PatientRow>[] {
  return [
    {
      accessorKey: 'name',
      id: 'name',
      header: t('dashboard.allCustomers.table.headers.name'),
      cell: ({ row }) => (
        <TruncateText className="w-fit max-w-fit text-start">
          {row.original.name}
        </TruncateText>
      ),
      size: 220
    },
    {
      accessorKey: 'phone',
      id: 'phone',
      header: t('dashboard.allCustomers.table.headers.phone'),
      cell: ({ row }) => (
        <TruncateText className="text-start" dir="ltr">
          {row.original.phone?.trim() ? row.original.phone : '-'}
        </TruncateText>
      )
    },
    {
      accessorKey: 'gender',
      id: 'gender',
      header: t('dashboard.allCustomers.table.headers.gender'),
      cell: ({ row }) => {
        const gender = row.original.gender;
        if (!gender) return '-';

        return t(`dashboard.allCustomers.gender.${gender}`);
      }
    }
  ];
}
