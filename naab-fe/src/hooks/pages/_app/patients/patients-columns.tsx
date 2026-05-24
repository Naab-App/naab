import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { CopyableText } from '@/components/common/copyable-text';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import type { PatientRow } from '@/hooks/pages/_app/patients/patient-row';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@naab/shared/phone';

export function buildPatientsColumns(t: TFunction): ColumnDef<PatientRow>[] {
  return [
    {
      accessorKey: 'name',
      header: t('patients.columns.name'),
      meta: { filterFieldId: 'fullName' },
      cell: (info) => {
        const patient = info.row.original;

        return (
          <div className="flex items-center gap-3">
            <UserAvatar
              name={patient.name}
              imageUrl={patient.avatar}
              size="md"
            />
            <TruncateText className="font-medium text-text-primary">
              {patient.name}
            </TruncateText>
          </div>
        );
      }
    },
    {
      accessorKey: 'family',
      header: t('patients.columns.family'),
      meta: { filterable: false },
      cell: (info) => {
        const familyName = info.getValue<string | null | undefined>();

        return (
          <TruncateText className="text-text-primary">
            {familyName?.trim() ? familyName : '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'phone',
      header: t('patients.columns.phone'),
      cell: (info) => {
        const phone = info.getValue<string | null | undefined>();
        if (!phone?.trim()) {
          return <span className="text-text-primary">-</span>;
        }

        const displayPhone =
          formatIsraelPalestinePhoneForLocalListDisplay(phone);

        return (
          <CopyableText
            value={displayPhone}
            textClassName="text-text-primary"
          />
        );
      }
    },
    {
      accessorKey: 'totalAmount',
      header: t('patients.columns.totalAmount'),
      meta: {
        align: 'center',
        filterFieldId: 'totalInvoiced',
        filterType: 'number'
      },
      cell: (info) => {
        const value = parseNumeric(info.getValue<number | null | undefined>());

        return (
          <span dir="ltr" className="font-medium text-text-primary">
            {formatCurrency(value)}
          </span>
        );
      }
    },
    {
      accessorKey: 'totalPaid',
      header: t('patients.columns.totalPaid'),
      meta: { align: 'center', filterType: 'number' },
      cell: (info) => {
        const value = parseNumeric(info.getValue<number | null | undefined>());

        return (
          <span dir="ltr" className="text-success font-medium">
            {formatCurrency(value)}
          </span>
        );
      }
    },
    {
      accessorKey: 'totalUnpaid',
      header: t('patients.columns.totalUnpaid'),
      meta: { align: 'center', filterType: 'number' },
      cell: (info) => {
        const value = parseNumeric(info.getValue<number | null | undefined>());

        return (
          <span
            dir="ltr"
            className={
              value > 0 ? 'text-error font-medium' : 'text-text-primary'
            }
          >
            {formatCurrency(value)}
          </span>
        );
      }
    },
    {
      id: 'actions',
      header: '',
      meta: { align: 'center', filterable: false }
    } as ColumnDef<PatientRow>
  ];
}
