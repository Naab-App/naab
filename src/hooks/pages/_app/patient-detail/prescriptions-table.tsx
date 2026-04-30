import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  PrescriptionResponse,
  PrescriptionStatus
} from '@/lib/convex/data/prescriptions';
import { hooks as prescriptionsHooks } from '@/lib/convex/data/prescriptions';
import { handleAppError } from '@/lib/errors';
import { downloadPrescription as previewPrescription } from '@/utils/pages/_app/patient-detail/download-prescription';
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
import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { PatientPrescriptionsPageResult } from '@/hooks/pages/_app/patient-detail/patient-prescriptions-page';

interface PrescriptionsTablePropsHook extends Pick<
  PatientPrescriptionsPageResult,
  | 'data'
  | 'advancedFilters'
  | 'tabFilter'
  | 'onTabFilterChange'
  | 'onSearchChange'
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

const prescriptionStatusBadgeVariants: Partial<
  Record<string, BadgeProps['variant']>
> = {
  active: 'default',
  completed: 'secondary',
  cancelled: 'destructive'
};

export function usePrescriptionsTable(props: PrescriptionsTablePropsHook) {
  const { t } = useTranslation();
  const {
    data,
    advancedFilters,
    tabFilter,
    onTabFilterChange,
    onSearchChange,
    isLoading,
    isFetching
  } = props;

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

  const deleteMutation = prescriptionsHooks.useDeletePrescription({
    onSuccess: () => {
      toast.success(t('patientDetail.prescriptions.deleteDialog.success'));
      setDeleteTarget(null);
    },
    onError: (error) => {
      handleAppError(error);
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
          patientName: props.patientDetail.patient.fullName,
          patientPhone: props.patientDetail.patient.phone,
          patientAge: props.patientDetail.patient.age,
          patientGender: props.patientDetail.patient.gender
        });
      } catch {
        toast.error(t('patientDetail.prescriptions.previewError'));
      }
    },
    [props.patientDetail.patient, t]
  );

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
            <Badge
              variant={prescriptionStatusBadgeVariants[status] ?? 'outline'}
            >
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
    [t]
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
      getActions: (row: PrescriptionResponse): RowAction[] => [
        {
          key: 'preview',
          label: t('patientDetail.prescriptions.previewPdf'),
          icon: EyeIcon,
          onClick: () => {
            void handlePreview(row);
          }
        },
        {
          key: 'delete',
          label: t('common.delete'),
          icon: TrashIcon,
          onClick: () => openDeleteDialog(row),
          destructive: true
        }
      ]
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
    onSearchChange,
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

export type PrescriptionsTableHook = ReturnType<typeof usePrescriptionsTable>;
