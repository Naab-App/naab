import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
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
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { CopyableText } from '@/components/common/copyable-text/copyable-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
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
  dateOfBirth: string | null;
  avatar?: string;
  allergyIds: string[];
}

const DEFAULT_TAB_FILTER = 'all';

interface UsePatientsParams {
  patientsData: PatientListResponse;
  isFetching?: boolean;
  onSearchChange?: (value: string) => void;
  onSortingChange?: (sorting: SortingState) => void;
  initialSorting?: SortingState;
  serverPagination?: ServerPaginationConfig;
}

export type PatientsHook = ReturnType<typeof usePatients>;

export function usePatients(params: UsePatientsParams) {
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
          patientDateOfBirth: selectedPatient.dateOfBirth ?? null,
          currentAllergyIds: selectedPatient.allergyIds
        }
      : null,
    onSuccess: () => {
      setSelectedPatient(null);
    }
  });
  const toggleStatusDialog = useTogglePatientStatusDialog();

  const data: Patient[] =
    params.patientsData.data?.map((p) => {
      const name = `${p.firstName} ${p.lastName}`.trim();
      const address = p.address ?? '';
      const createdAt = p.createdAt;
      const isActive = p.isActive ?? true;

      return {
        id: p.id,
        customId: p.customId ?? undefined,
        name,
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
        dateOfBirth: p.dateOfBirth ?? null,
        avatar: p.photoUrl ?? undefined,
        allergyIds: p.allergies?.map((a) => a.allergyId) ?? []
      };
    }) ?? [];

  const handleEdit = useCallback(
    (patient: Patient) => {
      setSelectedPatient(patient);
      editPatientDialog.openDialog();
    },
    [editPatientDialog]
  );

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
            <span className="font-medium text-text-primary">
              {patient.name}
            </span>
          </div>
        );
      }
    },
    {
      accessorKey: 'phone',
      header: t('patients.columns.phone'),
      cell: (info) => {
        const phone = info.getValue<string>();
        if (!phone) {
          return <span className="text-text-primary">-</span>;
        }

        return <CopyableText value={phone} textClassName="text-text-primary" />;
      }
    },
    {
      accessorKey: 'status',
      header: t('patients.columns.status'),
      meta: { align: 'center' },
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
      meta: { align: 'center' },
      cell: (info) => (
        <span dir="ltr" className="font-medium text-text-primary">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'totalPaid',
      header: t('patients.columns.totalPaid'),
      meta: { align: 'center' },
      cell: (info) => (
        <span dir="ltr" className="text-success font-medium">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'totalUnpaid',
      header: t('patients.columns.totalUnpaid'),
      meta: { align: 'center' },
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

  const editColumn: ColumnDef<Patient> = {
    id: 'actions',
    header: '',
    meta: { align: 'center' }
  };

  const columns: ColumnDef<Patient>[] = canUpdatePatient
    ? [...baseColumns, editColumn]
    : baseColumns;

  const tabs: DataTableTabsConfig<Patient> = {
    field: 'status',
    tabs: [
      { label: t('patients.tabs.active'), value: 'active' },
      { label: t('patients.tabs.inactive'), value: 'inactive' }
    ]
  };

  const action: DataTableAction | null = canCreatePatient
    ? {
        label: t('patients.action.addPatient'),
        icon: PlusIcon,
        onClick: () => addPatientDialog.openDialog(),
        disabled: !patientLimit.allowed,
        disabledReason: patientLimit.message ?? undefined,
        permission: PERMISSIONS.PATIENTS_CREATE
      }
    : null;

  const labels = {
    allTabLabel: t('patients.tabs.all'),
    entriesKey: 'patients.labels.entries',
    documentsKey: 'patients.labels.documents',
    entriesIcon: StethoscopeIcon,
    previousLabel: t('patients.labels.previous'),
    nextLabel: t('patients.labels.next'),
    emptyTitle: t('patients.labels.emptyMessage'),
    emptyDescription: t('patients.labels.emptyDescription'),
    emptyIcon: StethoscopeIcon,
    searchPlaceholder: t('patients.labels.searchPlaceholder')
  };

  const rowActions: DataTableRowActionsConfig<Patient> | undefined = useMemo(
    () =>
      canUpdatePatient
        ? {
            mode: 'inline',
            inlineStyle: 'icon',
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

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/patients',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = (value: 'all' | 'active' | 'inactive') => {
    navigate({ to: '/patients', search: (prev) => ({ ...prev, tab: value }) });
  };

  const router = useRouter();

  const handleRowClick = (patient: Patient) => {
    if (!patient.isActive) {
      return;
    }
    navigate({ to: '/patients/$patientId', params: { patientId: patient.id } });
  };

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

  const filterFields: FilterFieldDefinition[] = [
    { id: 'name', label: t('patients.columns.name'), type: 'string' },
    { id: 'phone', label: t('patients.columns.phone'), type: 'string' },
    {
      id: 'status',
      label: t('patients.columns.status'),
      type: 'enum',
      options: [
        { label: t('patients.status.active'), value: 'active' },
        { label: t('patients.status.inactive'), value: 'inactive' }
      ]
    },
    {
      id: 'totalInvoiced',
      label: t('patients.columns.totalAmount'),
      type: 'number'
    },
    { id: 'totalPaid', label: t('patients.columns.totalPaid'), type: 'number' },
    {
      id: 'totalUnpaid',
      label: t('patients.columns.totalUnpaid'),
      type: 'number'
    },
    {
      id: 'isActive',
      label: t('patients.columns.status'),
      type: 'boolean'
    },
    { id: 'email', label: t('patients.columns.email'), type: 'string' },
    { id: 'address', label: t('patients.columns.address'), type: 'string' }
  ];

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    filterFields,
    addPatientDialog,
    deletePatientDialog,
    editPatientDialog,
    toggleStatusDialog,
    isFetching: params.isFetching ?? false,
    tabFilter,
    handleTabFilterChange,
    handleRowClick: canReadPatient ? handleRowClick : undefined,
    handleRowHover: canReadPatient ? handleRowHover : undefined,
    onSearchChange: params.onSearchChange,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting,
    serverPagination: params.serverPagination
  };
}
