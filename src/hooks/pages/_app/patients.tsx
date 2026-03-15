import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { PatientListResponse } from '@/api/patients/types';
import {
  CheckCircleIcon,
  MinusCircleIcon,
  PencilSimpleIcon,
  PlusIcon,
  StethoscopeIcon
} from '@phosphor-icons/react';
import { useNavigate, useRouter, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { CopyableText } from '@/components/common/copyable-text/copyable-text';
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { useDeletePatientDialog } from '@/hooks/pages/_app/patients/delete-patient-dialog';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useTogglePatientStatusDialog } from '@/hooks/pages/_app/patients/toggle-patient-status-dialog';
import { formatCurrency } from '@/utils/common/currency';

export type PatientStatus = 'active' | 'inactive';

export interface Patient {
  id: string;
  customId?: string;
  name: string;
  family: string;
  phone: string;
  email: string;
  address: string;
  registered: string;
  totalPaid: number;
  totalUnpaid: number;
  totalAmount: number;
  isActive: boolean;
  status: PatientStatus;
  gender: 'male' | 'female' | 'other' | null;
  dentitionType: 'adult' | 'child';
  dateOfBirth: string | null;
  avatar?: string;
  allergyIds: string[];
}

const DEFAULT_TAB_FILTER = 'all';

interface UsePatientsOptions {
  patientsData: PatientListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
}

export type PatientsHook = ReturnType<typeof usePatients>;

export function usePatients(options: UsePatientsOptions) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/patients' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;

  const addPatientDialog = usePatientDialog();
  const deletePatientDialog = useDeletePatientDialog();
  const patientLimit = useSubscriptionLimit('patients');
  const { hasPermission } = usePermissions();
  const canCreatePatient = hasPermission(PERMISSIONS.PATIENTS_CREATE);
  const canReadPatient = hasPermission(PERMISSIONS.PATIENTS_READ);
  const canUpdatePatient = hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const editPatientDialog = usePatientDialog({
    patient: selectedPatient
      ? {
          patientId: selectedPatient.id,
          patientName: selectedPatient.name,
          patientPhone: selectedPatient.phone ?? null,
          patientGender: selectedPatient.gender ?? null,
          patientDentitionType: selectedPatient.dentitionType,
          currentAllergyIds: selectedPatient.allergyIds
        }
      : null,
    onSuccess: () => {
      setSelectedPatient(null);
    }
  });
  const toggleStatusDialog = useTogglePatientStatusDialog();

  const patientsDataItems = options.patientsData.data;
  const data: Patient[] = useMemo(
    () =>
      patientsDataItems?.map((p) => {
        const name = p.fullName;
        const address = p.address ?? '';
        const createdAt = p.createdAt;
        const isActive = p.isActive ?? true;

        return {
          id: p.id,
          customId: p.customId ?? undefined,
          name,
          family: p.family?.name ?? '',
          phone: p.phone ?? '',
          email: p.email ?? '',
          address,
          registered: createdAt,
          totalPaid: p.totalPaid ?? 0,
          totalUnpaid: p.totalUnpaid ?? 0,
          totalAmount: (p.totalPaid ?? 0) + (p.totalUnpaid ?? 0),
          isActive,
          status: isActive ? 'active' : 'inactive',
          gender: p.gender ?? null,
          dentitionType:
            ((p as typeof p & { dentitionType?: string }).dentitionType as
              | 'adult'
              | 'child') ?? 'adult',
          dateOfBirth: p.dateOfBirth ?? null,
          avatar: p.photoUrl ?? undefined,
          allergyIds: p.allergies?.map((a) => a.allergyId) ?? []
        };
      }) ?? [],
    [patientsDataItems]
  );

  const openEditDialog = editPatientDialog.openDialog;
  const handleEdit = useCallback(
    (patient: Patient) => {
      setSelectedPatient(patient);
      openEditDialog();
    },
    [openEditDialog]
  );

  const columns: ColumnDef<Patient>[] = useMemo(() => {
    const baseColumns: ColumnDef<Patient>[] = [
      {
        accessorKey: 'name',
        header: t('patients.columns.name'),
        meta: DATA_TABLE_SKELETONS.avatarText(),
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
        meta: {
          columnSettingsDefaultVisible: false,
          ...DATA_TABLE_SKELETONS.text(['62%'])
        },
        cell: (info) => {
          const familyName = info.getValue<string>();

          return (
            <TruncateText className="text-text-primary">
              {familyName || '-'}
            </TruncateText>
          );
        }
      },
      {
        accessorKey: 'phone',
        header: t('patients.columns.phone'),
        meta: DATA_TABLE_SKELETONS.text(['5.5rem']),
        cell: (info) => {
          const phone = info.getValue<string>();
          if (!phone) {
            return <span className="text-text-primary">-</span>;
          }

          return (
            <CopyableText value={phone} textClassName="text-text-primary" />
          );
        }
      },
      {
        accessorKey: 'status',
        header: t('patients.columns.status'),
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.badge(['5rem'])
        },
        cell: (info) => {
          const patient = info.row.original;

          return (
            <Badge
              variant={patient.isActive ? 'success' : 'secondary'}
              icon={
                patient.isActive ? (
                  <CheckCircleIcon weight="bold" />
                ) : (
                  <MinusCircleIcon weight="bold" />
                )
              }
              className="uppercase tracking-wide"
            >
              {patient.isActive
                ? t('patients.status.active')
                : t('patients.status.inactive')}
            </Badge>
          );
        }
      },
      {
        accessorKey: 'totalAmount',
        header: t('patients.columns.totalAmount'),
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.currency()
        },
        cell: (info) => (
          <span dir="ltr" className="font-medium text-text-primary">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'totalPaid',
        header: t('patients.columns.totalPaid'),
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.currency()
        },
        cell: (info) => (
          <span dir="ltr" className="text-success font-medium">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'totalUnpaid',
        header: t('patients.columns.totalUnpaid'),
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.currency()
        },
        cell: (info) => {
          const value = info.getValue<number>();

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

    if (!canUpdatePatient) return baseColumns;

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: '',
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.iconActions()
        }
      } as ColumnDef<Patient>
    ];
  }, [canUpdatePatient, t]);

  const tabs = useMemo<DataTableTabsConfig<Patient>>(
    () => ({
      field: 'status',
      tabs: [
        { label: t('patients.tabs.active'), value: 'active' },
        { label: t('patients.tabs.inactive'), value: 'inactive' }
      ]
    }),
    [t]
  );

  const openAddDialog = addPatientDialog.openDialog;
  const patientLimitAllowed = patientLimit.allowed;
  const patientLimitMessage = patientLimit.message;
  const action = useMemo<DataTableAction | null>(
    () =>
      canCreatePatient
        ? {
            label: t('patients.action.addPatient'),
            icon: PlusIcon,
            onClick: () => openAddDialog(),
            disabled: !patientLimitAllowed,
            disabledReason: patientLimitMessage ?? undefined,
            permission: PERMISSIONS.PATIENTS_CREATE
          }
        : null,
    [
      canCreatePatient,
      openAddDialog,
      patientLimitAllowed,
      patientLimitMessage,
      t
    ]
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
    () =>
      canUpdatePatient
        ? {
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
          }
        : undefined,
    [canUpdatePatient, handleEdit, t]
  );

  const handleTabFilterChange = useCallback(
    (value: 'all' | 'active' | 'inactive') => {
      navigate({
        to: '/patients',
        search: (prev) => ({
          ...prev,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
      });
    },
    [navigate]
  );

  const router = useRouter();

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

  const handleRowHover = useCallback(
    (patient: Patient) => {
      if (!patient.isActive) return;
      void router
        .preloadRoute({
          to: '/patients/$patientId',
          params: { patientId: patient.id }
        })
        .catch(() => undefined);
    },
    [router]
  );

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    addPatientDialog,
    deletePatientDialog,
    editPatientDialog,
    toggleStatusDialog,
    isLoading: options.isLoading ?? false,
    isFetching:
      (options.isFetching ?? false) ||
      deletePatientDialog.isDeleting ||
      toggleStatusDialog.isLoading,
    tabFilter,
    handleTabFilterChange,
    handleRowClick: canReadPatient ? handleRowClick : undefined,
    handleRowHover: canReadPatient ? handleRowHover : undefined
  };
}
