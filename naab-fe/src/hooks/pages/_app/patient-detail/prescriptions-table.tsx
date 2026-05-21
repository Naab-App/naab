import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig
} from '@/@types/common/data-table';
import type { GetPrescriptionsQueryParams } from '@/lib/convex/data/prescriptions';
import type { PrescriptionResponse } from '@/lib/convex/data/prescriptions';
import { hooks as prescriptionsHooks } from '@/lib/convex/data/prescriptions';
import { medicines as medicinesApi } from '@/lib/convex/data/medicines';
import { handleError } from '@/lib/errors';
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
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import {
  getPrescriptionDialogPermission,
  getPrescriptionEditPermission
} from '@/hooks/pages/_app/patient-detail/prescription-permissions';
import { downloadPrescriptionOnDemand as previewPrescription } from '@/utils/pages/_app/patient-detail/download-prescription-loader';

interface PrescriptionsTablePropsHook {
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
  const patientId = props.patientDetail.patientId;
  const [search, setSearch] = useState('');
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

  const deleteMutation = prescriptionsHooks.useDeletePrescription({
    onSuccess: () => {
      toast.success(t('patientDetail.prescriptions.deleteDialog.success'));
      setDeleteTarget(null);
    },
    onError: (error) => {
      handleError(error);
    }
  });

  const columns = useMemo<ColumnDef<PrescriptionResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'clinicalDiagnosis',
        header: t('patientDetail.prescriptions.columns.clinicalDiagnosis'),
        meta: { filterType: 'string' },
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
        meta: { filterable: false },
        cell: ({ row }) => {
          return t('patientDetail.prescriptions.medicationCount', {
            count: row.original.medicationCount
          });
        }
      },
      {
        accessorKey: 'dentistName',
        header: t('patientDetail.prescriptions.columns.dentist'),
        meta: { filterable: false },
        cell: ({ row }) => (
          <TruncateText className="text-text-primary">
            {row.original.dentistName ?? '\u2014'}
          </TruncateText>
        )
      },
      {
        accessorKey: 'status',
        header: t('patientDetail.prescriptions.columns.status'),
        meta: {
          filterType: 'enum',
          filterOptions: (['active', 'completed', 'cancelled'] as const).map(
            (value) => ({
              label: t(`patientDetail.prescriptions.status.${value}`),
              value
            })
          )
        },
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
        meta: { filterType: 'date' },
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

  const prescriptionFilterFields = useTableFilterFields(columns, []);
  const prescriptionTableFilters = useServerAdvancedFilters({
    fields: prescriptionFilterFields,
    feature: 'patient-prescriptions'
  });

  const queryParams = useMemo<GetPrescriptionsQueryParams>(() => {
    const params: GetPrescriptionsQueryParams = { patientId };
    const trimmedSearch = search.trim();

    if (trimmedSearch) {
      params.search = trimmedSearch;
    }
    if (prescriptionTableFilters.serializedFilter) {
      params.filter = prescriptionTableFilters.serializedFilter;
    }

    return params;
  }, [patientId, prescriptionTableFilters.serializedFilter, search]);

  const prescriptionsQuery = prescriptionsHooks.useGetPrescriptions(
    queryParams,
    {
      errorDisplay: 'inline'
    }
  );
  const sourcePrescriptionsQuery = prescriptionsHooks.useGetPrescriptions(
    { patientId },
    { errorDisplay: 'silent' }
  );
  const medicinesCatalogQuery = medicinesApi.useGetMedicines();
  const data = prescriptionsQuery.data ?? [];
  const isLoading = prescriptionsQuery.isLoading;
  const isFetching = prescriptionsQuery.isFetching;
  const isSourceEmpty =
    sourcePrescriptionsQuery.data !== undefined &&
    sourcePrescriptionsQuery.data.length === 0;
  const isMedicineCatalogEmpty =
    medicinesCatalogQuery.data !== undefined &&
    medicinesCatalogQuery.medicines.length === 0;

  const openCreateDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canCreatePrescriptions) {
      toast.error(t('patientDetail.prescriptions.dialog.permissionLostToast'));

      return;
    }

    if (isMedicineCatalogEmpty) {
      toast.info(t('patientDetail.prescriptions.addDisabledNoMedicines'));

      return;
    }

    setEditingPrescription(null);
    setDialogOpen(true);
  }, [
    canCreatePrescriptions,
    isMedicineCatalogEmpty,
    permissions.isPermissionsReady,
    t
  ]);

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
  }, [t, openEditDialog, openDeleteDialog, handlePreview]);

  const action = useMemo<DataTableAction>(
    () => ({
      label: t('patientDetail.prescriptions.addPrescription'),
      onClick: openCreateDialog,
      icon: PlusIcon,
      disabled: isMedicineCatalogEmpty,
      disabledReason: isMedicineCatalogEmpty
        ? t('patientDetail.prescriptions.addDisabledNoMedicines')
        : undefined,
      permission: getPrescriptionDialogPermission('create')
    }),
    [isMedicineCatalogEmpty, openCreateDialog, t]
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
    advancedFilters: prescriptionTableFilters.advancedFilters,
    rowActions,
    action,
    labels,
    isSourceEmpty,
    onSearchChange: setSearch,
    isLoading,
    isFetching,
    isError: prescriptionsQuery.isError,
    onRetry: () => {
      void prescriptionsQuery.refetch();
    },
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
