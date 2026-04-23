import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/lib/common/normalize-israel-palestine-phone';
import type { PatientListResponse } from '@/lib/convex/api';
import { PencilSimpleIcon, PlusIcon, StethoscopeIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { CopyableText } from '@/components/common/copyable-text/copyable-text';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

export interface Patient {
  id: string;
  customId: string | null;
  name: string;
  family: string | null | undefined;
  phone: string | null;
  email: string | null;
  address: string | null;
  registered: string;
  totalPaid: number;
  totalUnpaid: number;
  totalAmount: number;
  isActive: boolean;
  gender: 'male' | 'female' | 'other' | null;
  dateOfBirth: string | null;
  avatar: string | null;
  allergyIds: string[];
}

type PatientTabFilter = 'all' | 'active' | 'inactive';

interface PatientsPropsHook {
  patientsData: PatientListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: PatientTabFilter;
  onTabFilterChange: (value: PatientTabFilter) => void;
}

export type PatientsHook = ReturnType<typeof usePatients>;

export function usePatients(props:PatientsPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tabFilter, onTabFilterChange } = props;

  const [dialogPatient, setDialogPatient] = useState<Patient | null>(null);
  const patientDialog = usePatientDialog({
    patient: dialogPatient
      ? {
          patientId: dialogPatient.id,
          patientName: dialogPatient.name,
          patientPhone: dialogPatient.phone,
          patientGender: dialogPatient.gender,
          patientDateOfBirth: dialogPatient.dateOfBirth,
          currentAllergyIds: dialogPatient.allergyIds
        }
      : null,
    onSuccess: () => {
      setDialogPatient(null);
    }
  });

  const patientsDataItems = props.patientsData.data;
  const data: Patient[] = useMemo(
    () =>
      patientsDataItems?.map((p) => ({
        id: p.id,
        customId: p.customId,
        name: p.fullName,
        family: p.family?.name,
        phone: p.phone,
        email: p.email,
        address: p.address,
        registered: p.createdAt,
        totalPaid: p.totalPaid,
        totalUnpaid: p.totalUnpaid,
        totalAmount: p.totalPaid + p.totalUnpaid,
        isActive: p.isActive,
        gender: p.gender,
        dateOfBirth: p.dateOfBirth,
        avatar: p.photoUrl,
        allergyIds: p.allergies.map((a) => a.allergyId)
      })) ?? [],
    [patientsDataItems]
  );

  const openPatientDialog = patientDialog.openDialog;
  const handleEdit = useCallback(
    (patient: Patient) => {
      setDialogPatient(patient);
      openPatientDialog();
    },
    [openPatientDialog]
  );

  const columns: ColumnDef<Patient>[] = useMemo(() => {
    const baseColumns: ColumnDef<Patient>[] = [
      {
        accessorKey: 'name',
        header: t('patients.columns.name'),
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
        meta: { columnSettingsDefaultVisible: false },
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
        meta: { align: 'center' },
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
        meta: { align: 'center' },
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
        meta: { align: 'center' },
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
      }
    ];

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: '',
        meta: { align: 'center' }
      } as ColumnDef<Patient>
    ];
  }, [t]);

  const tabs = useMemo<DataTableTabsConfig<Patient>>(
    () => ({
      field: 'isActive',
      tabs: [
        { label: t('patients.tabs.active'), value: 'active' },
        { label: t('patients.tabs.inactive'), value: 'inactive' }
      ]
    }),
    [t]
  );

  const openAddDialog = useCallback(() => {
    setDialogPatient(null);
    openPatientDialog();
  }, [openPatientDialog]);
  const action = useMemo<DataTableAction | null>(
    () => ({
      label: t('patients.action.addPatient'),
      icon: PlusIcon,
      onClick: () => openAddDialog()
    }),
    [openAddDialog, t]
  );

  const labels = useMemo(
    () => ({
      allTabLabel: t('patients.tabs.all'),
      entriesKey: 'patients.labels.entries',
      documentsKey: 'patients.labels.documents',
      entriesIcon: StethoscopeIcon,
      previousLabel: t('patients.labels.previous'),
      nextLabel: t('patients.labels.next'),
      emptyTitle: t('patients.labels.emptyMessage'),
      emptyDescription: t('patients.labels.emptyDescription'),
      emptyIcon: StethoscopeIcon,
      searchPlaceholder: t('common.dataTable.searchPlaceholders.patients')
    }),
    [t]
  );

  const rowActions: DataTableRowActionsConfig<Patient> | undefined = useMemo(
    () => ({
      mode: 'menu',
      enableRowContextMenu: true,
      getActions: (patient) => [
        {
          key: 'edit',
          label: t('common.edit'),
          icon: PencilSimpleIcon,
          onClick: () => handleEdit(patient)
        }
      ]
    }),
    [handleEdit, t]
  );

  const handleRowClick = useCallback(
    (patient: Patient) => {
      if (!patient.isActive) {
        return;
      }
      navigate({
        to: '/patients/$patientId',
        params: { patientId: patient.id }
      });
    },
    [navigate]
  );

  const handleRowHover = useCallback((_patient: Patient) => undefined, []);

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    patientDialog,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter,
    handleTabFilterChange: onTabFilterChange,
    handleRowClick,
    handleRowHover
  };
}
