import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  PrescriptionResponse,
  PrescriptionStatus
} from '@/lib/convex/api';
import { api } from '@/lib/convex/live-data';
import { useQueryClient } from '@/lib/convex/live-state';
import {
  EyeIcon,
  NotepadIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { downloadPrescription as previewPrescription } from '@/components/pages/_app/patient-detail/download-prescription';
import { Badge } from '@/components/ui/badge';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { PatientPrescriptionsPageResult } from '@/hooks/pages/_app/patient-detail/patient-prescriptions-page';
import { handleApiError } from '@/utils/common/handle-api-error';

interface UsePrescriptionsTableOptions extends Pick<
  PatientPrescriptionsPageResult,
  | 'data'
  | 'advancedFilters'
  | 'tabFilter'
  | 'onTabFilterChange'
  | 'isLoading'
  | 'isFetching'
> {
  patientDetail: PatientDetailHook;
}

function normalizeTabFilter(value: string): 'all' | PrescriptionStatus {
  if (value === 'active' || value === 'cancelled') {
    return value;
  }

  return 'all';
}

export function usePrescriptionsTable(options: UsePrescriptionsTableOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const {
    data,
    advancedFilters,
    tabFilter,
    onTabFilterChange,
    isLoading,
    isFetching
  } = options;

  const handleTabFilterChange = useCallback(
    (value: string) => {
      onTabFilterChange(normalizeTabFilter(value));
    },
    [onTabFilterChange]
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrescription, setEditingPrescription] =
    useState<PrescriptionResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PrescriptionResponse | null>(
    null
  );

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
            {row.original.dentistName ?? '\u2014'}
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
        actions.push({
          key: 'delete',
          label: t('common.delete'),
          icon: TrashIcon,
          onClick: () => openDeleteDialog(row),
          destructive: true
        });

        return actions;
      }
    } satisfies DataTableRowActionsConfig<PrescriptionResponse>;
  }, [t, openDeleteDialog, handlePreview]);

  const action = useMemo<DataTableAction>(
    () => ({
      label: t('patientDetail.prescriptions.addPrescription'),
      onClick: openCreateDialog,
      icon: PlusIcon
    }),
    [t, openCreateDialog]
  );

  const tabs: DataTableTabsConfig<PrescriptionResponse> = useMemo(
    () => ({
      field: 'status',
      tabs: [
        {
          label: t('patientDetail.prescriptions.status.active'),
          value: 'active'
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
    advancedFilters,
    tabFilter,
    handleTabFilterChange,
    isLoading,
    isFetching,
    dialogOpen,
    editingPrescription,
    openCreateDialog,
    closeDialog,
    deleteTarget,
    closeDeleteDialog,
    confirmDelete
  };
}
