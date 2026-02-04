import { useCallback, useEffect, useState } from 'react';

import {
  CheckCircle,
  DotsThreeVerticalIcon,
  MinusCircle,
  PencilSimpleIcon,
  PlusIcon,
  StethoscopeIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { PatientListResponse } from '@/api/patients';
import { useAddPatientDialog } from './patients/add-patient-dialog';
import { useDeletePatientDialog } from './patients/delete-patient-dialog';
import { CopyableText } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { UserAvatar } from '@/components/ui/avatar';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import { usePermissions } from '@/hooks/common';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { useEditPatientDialog } from '@/hooks/pages/_app/patient-detail/edit-patient-dialog';
import { formatCurrency } from '@/utils/common';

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
  isActive: boolean;
  status: PatientStatus;
  gender: 'male' | 'female' | 'other' | null;
  dateOfBirth: string | null;
  avatar?: string;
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

  const addPatientDialog = useAddPatientDialog();
  const deletePatientDialog = useDeletePatientDialog();
  const patientLimit = useSubscriptionLimit('patients');
  const { hasPermission } = usePermissions();
  const canCreatePatient = hasPermission(PERMISSIONS.PATIENTS_CREATE);
  const canReadPatient = hasPermission(PERMISSIONS.PATIENTS_READ);
  const canUpdatePatient = hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const canDeletePatient = hasPermission(PERMISSIONS.PATIENTS_DELETE);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const editPatientDialog = useEditPatientDialog({
    patientId: selectedPatient?.id ?? '',
    patientName: selectedPatient?.name ?? '',
    patientPhone: selectedPatient?.phone ?? null,
    patientGender: selectedPatient?.gender ?? null,
    patientDateOfBirth: selectedPatient?.dateOfBirth ?? null,
    onSuccess: () => {
      setSelectedPatient(null);
    }
  });
  const deactivatePatientMutation = api.patients.hooks.useUpdatePatient({
    onSuccess: () => {
      toast.success(t('patients.deactivate.success'));
    },
    onError: () => {
      toast.error(t('patients.deactivate.error'));
    }
  });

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
        isActive,
        status: isActive ? 'active' : 'inactive',
        gender: p.gender ?? null,
        dateOfBirth: p.dateOfBirth ?? null,
        avatar: p.photoUrl ?? undefined
      };
    }) ?? [];

  const handleEditClick = useCallback(
    (patient: Patient, event: React.MouseEvent) => {
      event.stopPropagation();
      setSelectedPatient(patient);
      editPatientDialog.openDialog();
    },
    [editPatientDialog]
  );

  const handleDeleteClick = useCallback(
    (patient: Patient, event: React.MouseEvent) => {
      event.stopPropagation();
      deletePatientDialog.openDialog({ id: patient.id, name: patient.name });
    },
    [deletePatientDialog]
  );

  const handleDeactivateClick = useCallback(
    (patient: Patient, event: React.MouseEvent) => {
      event.stopPropagation();
      if (!patient.isActive || deactivatePatientMutation.isPending) {
        return;
      }
      deactivatePatientMutation.mutate({
        patientId: patient.id,
        body: { isActive: false }
      });
    },
    [deactivatePatientMutation]
  );

  const closeEditPatientDialog = useCallback(() => {
    editPatientDialog.closeDialog();
    setSelectedPatient(null);
  }, [editPatientDialog]);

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
                <CheckCircle weight="bold" />
              ) : (
                <MinusCircle weight="bold" />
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

  const actionsColumn: ColumnDef<Patient> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' },
    cell: (info) => {
      const patient = info.row.original;
      if (!canUpdatePatient && !canDeletePatient) {
        return null;
      }
      return (
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                className="size-9"
                aria-label={t('common.menu')}
              />
            }
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <DotsThreeVerticalIcon className="size-5" />
          </MenuTrigger>
          <MenuPopup align="end" className="w-48">
            {canUpdatePatient && (
              <MenuItem
                className="cursor-pointer"
                onClick={(event) => handleEditClick(patient, event)}
              >
                <PencilSimpleIcon className="size-4" />
                {t('common.edit')}
              </MenuItem>
            )}
            {canUpdatePatient && (
              <MenuItem
                className="cursor-pointer"
                disabled={!patient.isActive || deactivatePatientMutation.isPending}
                onClick={(event) => handleDeactivateClick(patient, event)}
              >
                <MinusCircle className="size-4" />
                {t('patients.deactivate.label')}
              </MenuItem>
            )}
            {canDeletePatient && (
              <MenuItem
                className="cursor-pointer"
                variant="destructive"
                onClick={(event) => handleDeleteClick(patient, event)}
              >
                <TrashIcon className="size-4" />
                {t('common.delete')}
              </MenuItem>
            )}
          </MenuPopup>
        </Menu>
      );
    }
  };

  const columns: ColumnDef<Patient>[] =
    canUpdatePatient || canDeletePatient
      ? [...baseColumns, actionsColumn]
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
      onClick: addPatientDialog.openDialog,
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
    emptyIcon: StethoscopeIcon
  };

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

  const handleRowClick = (patient: Patient) => {
    navigate({ to: '/patients/$patientId', params: { patientId: patient.id } });
  };

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    addPatientDialog,
    deletePatientDialog,
    editPatientDialog: {
      ...editPatientDialog,
      closeDialog: closeEditPatientDialog
    },
    isFetching: params.isFetching ?? false,
    tabFilter,
    handleTabFilterChange,
    handleRowClick: canReadPatient ? handleRowClick : undefined,
    onSearchChange: params.onSearchChange,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting,
    serverPagination: params.serverPagination
  };
}
