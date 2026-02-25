import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type {
  PrescriptionListFilters,
  PrescriptionResponse
} from '@/api/prescriptions/types';
import {
  DownloadSimpleIcon,
  NotepadIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { downloadPrescription } from '@/components/pages/_app/patient-detail/download-prescription';
import { Badge } from '@/components/ui/badge';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePrescriptionFilterFields } from '@/hooks/pages/_app/patient-detail/prescriptions-filter-fields';
import { handleApiError } from '@/utils/common/handle-api-error';

interface UsePrescriptionsTableProps {
  patientDetail: PatientDetailHook;
}

export type PrescriptionsTableHook = ReturnType<typeof usePrescriptionsTable>;

export function usePrescriptionsTable(props: UsePrescriptionsTableProps) {
  const { t } = useTranslation();
  const canCreate = true;
  const canUpdate = true;
  const canDelete = true;
  const patientId = props.patientDetail.patientId;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrescription, setEditingPrescription] =
    useState<PrescriptionResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PrescriptionResponse | null>(
    null
  );
  const [search, setSearch] = useState('');
  const prescriptionFilterFields = usePrescriptionFilterFields();
  const serverFilters = useServerAdvancedFilters(
    prescriptionFilterFields,
    'prescriptions'
  );

  const queryParams = useMemo(() => {
    const params: PrescriptionListFilters = {
      patientId,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      limit: 100
    };
    if (search) {
      params.search = search;
    }
    if (serverFilters.serializedFilter) {
      params.filter = serverFilters.serializedFilter;
    }

    return params;
  }, [patientId, search, serverFilters.serializedFilter]);

  const prescriptionsQuery =
    api.prescriptions.hooks.useGetPrescriptions(queryParams);

  const deleteMutation = api.prescriptions.hooks.useDeletePrescription({
    onSuccess: () => {
      toast.success(t('patientDetail.prescriptions.deleteDialog.success'));
      setDeleteTarget(null);
    },
    onError: (error) => {
      handleApiError(error);
    }
  });

  const openCreateDialog = useCallback(() => {
    setEditingPrescription(null);
    setDialogOpen(true);
  }, []);

  const openEditDialog = useCallback((prescription: PrescriptionResponse) => {
    setEditingPrescription(prescription);
    setDialogOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setDialogOpen(false);
    setEditingPrescription(null);
  }, []);

  const openDeleteDialog = useCallback((prescription: PrescriptionResponse) => {
    setDeleteTarget(prescription);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setDeleteTarget(null);
  }, []);

  const confirmDelete = useCallback(() => {
    if (deleteTarget) {
      const targetId = deleteTarget.id;
      setDeleteTarget(null);
      deleteMutation.mutate(targetId);
    }
  }, [deleteTarget, deleteMutation]);

  const handleDownload = useCallback(
    async (prescription: PrescriptionResponse) => {
      try {
        await downloadPrescription({
          prescription,
          patientName: props.patientDetail.patient.fullName,
          patientPhone: props.patientDetail.patient.phone,
          patientAge: props.patientDetail.patient.age,
          patientGender: props.patientDetail.patient.gender
        });
      } catch {
        toast.error(t('patientDetail.prescriptions.downloadError'));
      }
    },
    [props.patientDetail.patient, t]
  );

  const data = useMemo(() => {
    return prescriptionsQuery.data?.data ?? [];
  }, [prescriptionsQuery.data]);

  const statusBadgeVariant = useCallback((status: string) => {
    switch (status) {
      case 'active':
        return 'default' as const;
      case 'completed':
        return 'secondary' as const;
      case 'cancelled':
        return 'destructive' as const;
      default:
        return 'outline' as const;
    }
  }, []);

  const columns = useMemo<ColumnDef<PrescriptionResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'clinicalDiagnosis',
        header: t('patientDetail.prescriptions.columns.clinicalDiagnosis'),
        cell: ({ row }) => {
          const diagnosis = row.original.clinicalDiagnosis;
          if (!diagnosis) return '—';

          return diagnosis.length > 60
            ? `${diagnosis.slice(0, 60)}...`
            : diagnosis;
        }
      },
      {
        accessorKey: 'medicationCount',
        header: t('patientDetail.prescriptions.columns.medications'),
        cell: ({ row }) => {
          return t('patientDetail.prescriptions.medicationCount', {
            count: row.original.medicationCount
          });
        }
      },
      {
        accessorKey: 'dentistName',
        header: t('patientDetail.prescriptions.columns.dentist'),
        cell: ({ row }) => row.original.dentistName ?? '—'
      },
      {
        accessorKey: 'status',
        header: t('patientDetail.prescriptions.columns.status'),
        cell: ({ row }) => {
          const status = row.original.status;

          return (
            <Badge variant={statusBadgeVariant(status)}>
              {t(`patientDetail.prescriptions.status.${status}`)}
            </Badge>
          );
        }
      },
      {
        accessorKey: 'createdAt',
        header: t('patientDetail.prescriptions.columns.date'),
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
    ],
    [t, statusBadgeVariant]
  );

  const rowActions = useMemo(() => {
    type RowAction = ReturnType<
      NonNullable<DataTableRowActionsConfig<PrescriptionResponse>['getActions']>
    >[number];

    return {
      mode: 'inline' as const,
      inlineStyle: 'icon' as const,
      enableRowContextMenu: true,
      actionsColumnWidth: 120,
      getActions: (row: PrescriptionResponse) => {
        const actions: RowAction[] = [
          {
            key: 'download',
            label: t('patientDetail.prescriptions.downloadPdf'),
            icon: DownloadSimpleIcon,
            onClick: () => {
              void handleDownload(row);
            }
          }
        ];
        if (canUpdate) {
          actions.push({
            key: 'edit',
            label: t('common.edit'),
            icon: PencilSimpleIcon,
            onClick: () => openEditDialog(row)
          });
        }
        if (canDelete) {
          actions.push({
            key: 'delete',
            label: t('common.delete'),
            icon: TrashIcon,
            onClick: () => openDeleteDialog(row),
            destructive: true
          });
        }

        return actions;
      }
    } satisfies DataTableRowActionsConfig<PrescriptionResponse>;
  }, [
    t,
    canUpdate,
    canDelete,
    openEditDialog,
    openDeleteDialog,
    handleDownload
  ]);

  const action = useMemo<DataTableAction | undefined>(() => {
    if (!canCreate) return undefined;

    return {
      label: t('patientDetail.prescriptions.addPrescription'),
      onClick: openCreateDialog,
      icon: PlusIcon
    };
  }, [canCreate, t, openCreateDialog]);

  const labels = useMemo(
    () => ({
      entriesKey: 'patientDetail.prescriptions.labels.entries',
      entriesIcon: NotepadIcon,
      emptyTitle: t('patientDetail.prescriptions.noPrescriptions'),
      emptyDescription: t(
        'patientDetail.prescriptions.noPrescriptionsDescription'
      ),
      emptyIcon: NotepadIcon,
      searchPlaceholder: t('common.dataTable.searchPlaceholders.prescriptions')
    }),
    [t]
  );

  return {
    data,
    columns,
    rowActions,
    action,
    labels,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    isFetching: prescriptionsQuery.isFetching,
    dialogOpen,
    editingPrescription,
    openCreateDialog,
    closeDialog,
    deleteTarget,
    closeDeleteDialog,
    confirmDelete
  };
}
