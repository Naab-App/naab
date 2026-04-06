import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type {
  PrescriptionListFilters,
  PrescriptionResponse,
  PrescriptionStatus
} from '@/api/prescriptions/types';
import {
  EyeIcon,
  NotepadIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { downloadPrescription as previewPrescription } from '@/components/pages/_app/patient-detail/download-prescription';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePrescriptionFilterFields } from '@/hooks/pages/_app/patient-detail/prescriptions-filter-fields';
import { handleApiError } from '@/utils/common/handle-api-error';

type PrescriptionSortBy = 'status' | 'createdAt';

const PRESCRIPTION_SORT_MAPPING: ColumnSortMapping<PrescriptionSortBy> = {
  status: 'status',
  createdAt: 'createdAt'
};

interface UsePrescriptionsTableOptions {
  patientDetail: PatientDetailHook;
}

export type PrescriptionsTableHook = ReturnType<typeof usePrescriptionsTable>;

export function usePrescriptionsTable(options: UsePrescriptionsTableOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { hasAnyPermission } = usePermissions();
  const canCreate = hasAnyPermission([
    PERMISSIONS.MY_VISITS_CREATE,
    PERMISSIONS.OTHER_VISITS_CREATE
  ]);
  const canDelete = hasAnyPermission([
    PERMISSIONS.MY_VISITS_DELETE,
    PERMISSIONS.OTHER_VISITS_DELETE
  ]);
  const patientId = options.patientDetail.patientId;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrescription, setEditingPrescription] =
    useState<PrescriptionResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PrescriptionResponse | null>(
    null
  );
  const [search, setSearch] = useState('');
  const [tabFilter, setTabFilter] = useState<'all' | PrescriptionStatus>('all');
  const prescriptionFilterFields = usePrescriptionFilterFields();
  const serverFilters = useServerAdvancedFilters({
    fields: prescriptionFilterFields,
    feature: 'prescriptions'
  });
  const serverSort = useServerSort(PRESCRIPTION_SORT_MAPPING, [
    { id: 'createdAt', desc: true }
  ]);

  const queryParams = useMemo(() => {
    const params: PrescriptionListFilters = {
      patientId,
      limit: 100
    };
    if (search) {
      params.search = search;
    }
    if (tabFilter !== 'all') {
      params.status = tabFilter;
    }
    if (serverFilters.serializedFilter) {
      params.filter = serverFilters.serializedFilter;
    }
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy as PrescriptionSortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return params;
  }, [
    patientId,
    search,
    tabFilter,
    serverFilters.serializedFilter,
    serverSort.sortParams
  ]);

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

  const handlePreview = useCallback(
    async (prescription: PrescriptionResponse) => {
      try {
        await previewPrescription({
          prescription,
          patientName: options.patientDetail.patient.fullName,
          patientPhone: options.patientDetail.patient.phone,
          patientAge: options.patientDetail.patient.age,
          patientGender: options.patientDetail.patient.gender,
          queryClient
        });
      } catch {
        toast.error(t('patientDetail.prescriptions.previewError'));
      }
    },
    [options.patientDetail.patient, t, queryClient]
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
        cell: ({ row }) => {
          return t('patientDetail.prescriptions.medicationCount', {
            count: row.original.medicationCount
          });
        }
      },
      {
        accessorKey: 'dentistName',
        header: t('patientDetail.prescriptions.columns.dentist'),
        cell: ({ row }) => (
          <TruncateText className="text-text-primary">
            {row.original.dentistName ?? '—'}
          </TruncateText>
        )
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
            key: 'preview',
            label: t('patientDetail.prescriptions.previewPdf'),
            icon: EyeIcon,
            onClick: () => {
              void handlePreview(row);
            }
          }
        ];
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
  }, [t, canDelete, openDeleteDialog, handlePreview]);

  const action = useMemo<DataTableAction | undefined>(() => {
    if (!canCreate) return undefined;

    return {
      label: t('patientDetail.prescriptions.addPrescription'),
      onClick: openCreateDialog,
      icon: PlusIcon
    };
  }, [canCreate, t, openCreateDialog]);

  const tabs: DataTableTabsConfig<PrescriptionResponse> = useMemo(
    () => ({
      field: 'status',
      tabs: [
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
    }),
    [t]
  );

  const labels = useMemo(
    () => ({
      allTabLabel: t('common.filters.all'),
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
    tabs,
    rowActions,
    action,
    labels,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    tabFilter,
    handleTabFilterChange: setTabFilter,
    serverSort,
    isLoading: prescriptionsQuery.isLoading,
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
