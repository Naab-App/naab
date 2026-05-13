import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig
} from '@/@types/common/data-table';
import type { PrescriptionResponse } from '@/lib/convex/data/prescriptions';
import { hooks as prescriptionsHooks } from '@/lib/convex/data/prescriptions';
import { handleAppError } from '@/lib/errors';
import {
  EyeIcon,
  NotepadIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { PatientPrescriptionsPageResult } from '@/hooks/pages/_app/patient-detail/patient-prescriptions-page';
import {
  getPrescriptionDialogPermission,
  getPrescriptionEditPermission
} from '@/hooks/pages/_app/patient-detail/prescription-permissions';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';
import {
  downloadPrescription as previewPrescription,
  warmPrescriptionPreview,
  warmPrescriptionPreviewResources
} from '@/utils/pages/_app/patient-detail/download-prescription';

interface PrescriptionsTablePropsHook extends Pick<
  PatientPrescriptionsPageResult,
  'data' | 'onSearchChange' | 'isSourceEmpty' | 'isLoading' | 'isFetching'
> {
  patientDetail: PatientDetailHook;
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
  const { data, onSearchChange, isLoading, isFetching } = props;
  const permissions = usePermissions();
  const canCreatePrescriptions =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PRESCRIPTIONS_CREATE);
  const canEditPrescriptions =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PRESCRIPTIONS_UPDATE);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrescription, setEditingPrescription] =
    useState<PrescriptionResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PrescriptionResponse | null>(
    null
  );
  const permissionCloseToastShownRef = useRef(false);
  const isEditDialog = !!editingPrescription;
  const hasDialogPermission = isEditDialog
    ? canEditPrescriptions
    : canCreatePrescriptions;

  useEffect(
    () => scheduleAfterFirstPaint(warmPrescriptionPreviewResources),
    []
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
    if (permissions.isPermissionsReady && !canCreatePrescriptions) {
      toast.error(t('patientDetail.prescriptions.dialog.permissionLostToast'));

      return;
    }

    setEditingPrescription(null);
    setDialogOpen(true);
  }, [canCreatePrescriptions, permissions.isPermissionsReady, t]);

  const openEditDialog = useCallback(
    (prescription: PrescriptionResponse) => {
      if (permissions.isPermissionsReady && !canEditPrescriptions) {
        toast.error(
          t('patientDetail.prescriptions.dialog.permissionLostToast')
        );

        return;
      }

      setEditingPrescription(prescription);
      setDialogOpen(true);
    },
    [canEditPrescriptions, permissions.isPermissionsReady, t]
  );

  const closeDialog = useCallback(() => {
    setDialogOpen(false);
    setEditingPrescription(null);
  }, []);

  useEffect(() => {
    if (!dialogOpen) {
      permissionCloseToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    if (hasDialogPermission) {
      permissionCloseToastShownRef.current = false;

      return;
    }

    setDialogOpen(false);
    setEditingPrescription(null);
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('patientDetail.prescriptions.dialog.permissionLostToast'));
    }
  }, [dialogOpen, hasDialogPermission, permissions.isPermissionsReady, t]);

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

  const handlePreviewIntent = useCallback(
    (prescription: PrescriptionResponse) => {
      warmPrescriptionPreview({
        prescription,
        patientName: props.patientDetail.patient.fullName,
        patientPhone: props.patientDetail.patient.phone,
        patientAge: props.patientDetail.patient.age,
        patientGender: props.patientDetail.patient.gender
      });
    },
    [props.patientDetail.patient]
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
          key: 'edit',
          label: t('common.edit'),
          icon: PencilSimpleIcon,
          permission: getPrescriptionEditPermission(),
          onClick: () => openEditDialog(row)
        },
        {
          key: 'preview',
          label: t('patientDetail.prescriptions.previewPdf'),
          icon: EyeIcon,
          onIntent: () => handlePreviewIntent(row),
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
  }, [t, openEditDialog, openDeleteDialog, handlePreview, handlePreviewIntent]);

  const action = useMemo<DataTableAction>(
    () => ({
      label: t('patientDetail.prescriptions.addPrescription'),
      onClick: openCreateDialog,
      icon: PlusIcon,
      permission: getPrescriptionDialogPermission('create')
    }),
    [t, openCreateDialog]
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
    rowActions,
    action,
    labels,
    isSourceEmpty: props.isSourceEmpty,
    onSearchChange,
    isLoading,
    isFetching,
    dialogOpen,
    editingPrescription,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    deleteTarget,
    closeDeleteDialog,
    confirmDelete
  };
}

export type PrescriptionsTableHook = ReturnType<typeof usePrescriptionsTable>;
