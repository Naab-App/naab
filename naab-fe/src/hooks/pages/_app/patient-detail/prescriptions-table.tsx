import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  DataTableAction,
  DataTableRowActionsConfig
} from '@/@types/common/data-table';
import { medicines as medicinesApi } from '@/lib/convex/data/medicines';
import type {
  GetPrescriptionsQueryParams,
  PrescriptionResponse
} from '@/lib/convex/data/prescriptions';
import { hooks as prescriptionsHooks } from '@/lib/convex/data/prescriptions';
import { handleError } from '@/lib/errors';
import {
  EyeIcon,
  NotepadIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  PRESCRIPTION_CREATE_REQUIREMENT,
  PRESCRIPTION_EDIT_REQUIREMENT
} from '@/constants/core/prescription-requirements';
import { usePermissions } from '@/hooks/common/permissions';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { buildPrescriptionColumns } from '@/hooks/pages/_app/patient-detail/prescriptions-table-columns';
import { downloadPrescriptionOnDemand as previewPrescription } from '@/utils/pages/_app/patient-detail/download-prescription-loader';

interface PrescriptionsTablePropsHook {
  patientDetail: PatientDetailHook;
}

export function usePrescriptionsTable(props: PrescriptionsTablePropsHook) {
  const { t } = useTranslation();
  const patientId = props.patientDetail.patientId;
  const [search, setSearch] = useState('');
  const permissions = usePermissions();
  const canCreatePrescriptions =
    permissions.isPermissionsReady &&
    permissions.canAccess(PRESCRIPTION_CREATE_REQUIREMENT);
  const canEditPrescriptions =
    permissions.isPermissionsReady &&
    permissions.canAccess(PRESCRIPTION_EDIT_REQUIREMENT);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrescription, setEditingPrescription] =
    useState<PrescriptionResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PrescriptionResponse | null>(
    null
  );
  const permissionCloseToastShownRef = useRef(false);
  const isEditDialog = editingPrescription !== null;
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

  const columns = useMemo(() => buildPrescriptionColumns(t), [t]);
  const prescriptionFilterFields = useTableFilterFields(columns);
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

  const rowActions = useMemo(
    (): DataTableRowActionsConfig<PrescriptionResponse> => ({
      mode: 'inline',
      inlineStyle: 'icon',
      enableRowContextMenu: true,
      actionsColumnWidth: 120,
      getActions: (row) => [
        {
          key: 'edit',
          label: t('common.edit'),
          icon: PencilSimpleIcon,
          permission: PRESCRIPTION_EDIT_REQUIREMENT,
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
    }),
    [handlePreview, openDeleteDialog, openEditDialog, t]
  );

  const action = useMemo<DataTableAction>(
    () => ({
      label: t('patientDetail.prescriptions.addPrescription'),
      onClick: openCreateDialog,
      icon: PlusIcon,
      disabled: isMedicineCatalogEmpty,
      disabledReason: isMedicineCatalogEmpty
        ? t('patientDetail.prescriptions.addDisabledNoMedicines')
        : undefined,
      permission: PRESCRIPTION_CREATE_REQUIREMENT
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

  const handleRetry = useCallback(() => {
    void prescriptionsQuery.refetch();
  }, [prescriptionsQuery.refetch]);

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<PrescriptionResponse, unknown> => ({
      tableId: 'patient-prescriptions',
      columns,
      data,
      isLoading,
      isFetching,
      action,
      rowActions,
      labels,
      isSourceEmpty,
      isError: prescriptionsQuery.isError,
      onRetry: handleRetry,
      advancedFilters: prescriptionTableFilters.advancedFilters,
      onSearchChange: setSearch,
      containerClassName: 'px-0',
      initialSorting: [{ id: 'createdAt', desc: true }],
      serverSideSearch: true
    }),
    [
      action,
      columns,
      data,
      handleRetry,
      isFetching,
      isLoading,
      isSourceEmpty,
      labels,
      prescriptionTableFilters.advancedFilters,
      prescriptionsQuery.isError,
      rowActions
    ]
  );

  return {
    dataTablePageProps,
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
