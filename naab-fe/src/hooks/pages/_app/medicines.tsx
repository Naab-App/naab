import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { MedicineListItem } from '@/lib/convex/data/medicines';
import { medicines as medicinesApi } from '@/lib/convex/data/medicines';
import { handleError } from '@/lib/errors';
import type { MedicineTabFilter } from '@/schemas/routes/_app/medicines';
import {
  PencilSimpleIcon,
  PillIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';

type MedicineRow = MedicineListItem;

function renderMedicineTextCell(value: string | null | undefined) {
  if (!value) {
    return <span className="text-text-tertiary">—</span>;
  }

  return (
    <TruncateText className="w-fit min-w-0 max-w-48 text-start text-text-primary">
      {value}
    </TruncateText>
  );
}

interface MedicinesPropsHook {
  medicinesData: MedicineRow[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: MedicineTabFilter;
  onTabFilterChange: (value: MedicineTabFilter) => void;
  onSearchChange: (value: string) => void;
}

interface MedicineDialogState {
  isOpen: boolean;
  medicine: MedicineRow | null;
  openCreate: () => void;
  openEdit: (medicine: MedicineRow) => void;
  close: () => void;
}

interface DeleteDialogState {
  isOpen: boolean;
  medicine: MedicineRow | null;
  open: (medicine: MedicineRow) => void;
  close: () => void;
  confirm: () => void;
}

export type MedicinesHook = ReturnType<typeof useMedicines>;

export function useMedicinesColumns() {
  const { t } = useTranslation();

  return useMemo<ColumnDef<MedicineRow>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('medicinesPage.columns.name'),
        meta: {
          filterType: 'string',
          filterLabel: t('medicinesPage.columns.name')
        },
        cell: (info) => {
          const row = info.row.original;

          return (
            <div className="flex flex-col gap-0.5 min-w-0">
              <TruncateText className="w-fit min-w-0 max-w-56 text-start font-medium text-text-primary">
                {row.name}
              </TruncateText>
              {row.specialInstructions && (
                <TruncateText className="w-fit min-w-0 max-w-56 text-start text-xs text-text-tertiary">
                  {row.specialInstructions}
                </TruncateText>
              )}
            </div>
          );
        }
      },
      {
        accessorKey: 'dosage',
        header: t('patientDetail.prescriptions.dialog.dosage'),
        meta: {
          filterType: 'string',
          filterLabel: t('patientDetail.prescriptions.dialog.dosage')
        },
        cell: (info) => renderMedicineTextCell(info.getValue<string | null>())
      },
      {
        accessorKey: 'route',
        header: t('patientDetail.prescriptions.dialog.route'),
        meta: {
          filterType: 'string',
          filterLabel: t('patientDetail.prescriptions.dialog.route')
        },
        cell: (info) => renderMedicineTextCell(info.getValue<string | null>())
      },
      {
        accessorKey: 'frequency',
        header: t('patientDetail.prescriptions.dialog.frequency'),
        meta: {
          filterType: 'string',
          filterLabel: t('patientDetail.prescriptions.dialog.frequency')
        },
        cell: (info) => renderMedicineTextCell(info.getValue<string | null>())
      },
      {
        accessorKey: 'duration',
        header: t('patientDetail.prescriptions.dialog.duration'),
        meta: {
          filterType: 'string',
          filterLabel: t('patientDetail.prescriptions.dialog.duration')
        },
        cell: (info) => renderMedicineTextCell(info.getValue<string | null>())
      },
      {
        accessorKey: 'updatedAt',
        header: t('medicinesPage.columns.date'),
        meta: {
          filterType: 'date',
          filterLabel: t('medicinesPage.columns.date')
        },
        cell: (info) => {
          const date = new Date(info.getValue<string>());

          return (
            <span className="text-text-secondary text-sm">
              {date.toLocaleDateString()}
            </span>
          );
        }
      }
    ],
    [t]
  );
}

export function useMedicines(props: MedicinesPropsHook) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const removeMedicine = medicinesApi.useDeleteMedicine();
  const data = props.medicinesData;
  const canCreateMedicines =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.MEDICINES_CREATE);
  const canUpdateMedicines =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.MEDICINES_UPDATE);
  const canDeleteMedicines =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.MEDICINES_DELETE);
  const canUseMedicineRowActions = canUpdateMedicines || canDeleteMedicines;

  const [isMedicineDialogOpen, setIsMedicineDialogOpen] = useState(false);
  const [medicineDialogTarget, setMedicineDialogTarget] =
    useState<MedicineRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MedicineRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const openMedicineDialogCreate = useCallback(() => {
    setMedicineDialogTarget(null);
    setIsMedicineDialogOpen(true);
  }, []);

  const openMedicineDialogEdit = useCallback((medicine: MedicineRow) => {
    setMedicineDialogTarget(medicine);
    setIsMedicineDialogOpen(true);
  }, []);

  const closeMedicineDialog = useCallback(() => {
    setIsMedicineDialogOpen(false);
    setTimeout(() => {
      setMedicineDialogTarget(null);
    }, 300);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setIsDeleteOpen(false);
    setTimeout(() => {
      setDeleteTarget(null);
    }, 300);
  }, []);

  useEffect(() => {
    if (!permissions.isPermissionsReady || !isMedicineDialogOpen) {
      return;
    }

    const canUseCurrentMedicineDialog = medicineDialogTarget
      ? canUpdateMedicines
      : canCreateMedicines;
    if (canUseCurrentMedicineDialog) {
      return;
    }

    closeMedicineDialog();
    toast.error(t('errors.permissionDenied'));
  }, [
    canCreateMedicines,
    canUpdateMedicines,
    closeMedicineDialog,
    isMedicineDialogOpen,
    medicineDialogTarget,
    permissions.isPermissionsReady,
    t
  ]);

  useEffect(() => {
    if (
      !permissions.isPermissionsReady ||
      !isDeleteOpen ||
      canDeleteMedicines
    ) {
      return;
    }

    closeDeleteDialog();
    toast.error(t('errors.permissionDenied'));
  }, [
    canDeleteMedicines,
    closeDeleteDialog,
    isDeleteOpen,
    permissions.isPermissionsReady,
    t
  ]);

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    closeDeleteDialog();
    void removeMedicine
      .mutateAsync(target.id)
      .then(() => {
        toast.success(t('medicinesPage.toast.deleted'));
      })
      .catch((error) => {
        handleError(error, { forceToast: true });
      });
  }, [closeDeleteDialog, deleteTarget, removeMedicine, t]);

  const handleDelete = useCallback((medicine: MedicineRow) => {
    setDeleteTarget(medicine);
    setIsDeleteOpen(true);
  }, []);

  const medicinesColumns = useMedicinesColumns();

  const columnsWithActions: ColumnDef<MedicineRow>[] = useMemo(() => {
    if (!canUseMedicineRowActions) {
      return medicinesColumns;
    }

    return [
      ...medicinesColumns,
      {
        id: 'actions',
        header: '',
        meta: { align: 'end' }
      }
    ];
  }, [canUseMedicineRowActions, medicinesColumns]);

  const action: DataTableAction = {
    label: t('medicinesPage.action.addMedicine'),
    icon: PlusIcon,
    onClick: openMedicineDialogCreate
  };

  const rowActions: DataTableRowActionsConfig<MedicineRow> | undefined =
    useMemo(() => {
      if (!canUseMedicineRowActions) {
        return undefined;
      }

      return {
        mode: 'menu' as const,
        enableRowContextMenu: true,
        menuWidthClassName: 'w-44',
        getActions: (medicine: MedicineRow) => [
          {
            key: 'edit',
            label: t('common.edit'),
            icon: PencilSimpleIcon,
            permission: { permission: PERMISSIONS.MEDICINES_UPDATE },
            onClick: () => openMedicineDialogEdit(medicine)
          },
          {
            key: 'delete',
            label: t('common.delete'),
            icon: TrashIcon,
            destructive: true,
            permission: { permission: PERMISSIONS.MEDICINES_DELETE },
            onClick: () => handleDelete(medicine)
          }
        ]
      };
    }, [canUseMedicineRowActions, handleDelete, openMedicineDialogEdit, t]);

  const tabs: DataTableTabsConfig<MedicineRow> = useMemo(
    () => ({
      field: 'createdAt',
      tabs: [{ label: t('medicinesPage.tabs.recently'), value: 'recently' }]
    }),
    [t]
  );

  const labels = {
    allTabLabel: t('medicinesPage.tabs.all'),
    entriesKey: 'medicinesPage.labels.entries',
    documentsKey: 'medicinesPage.labels.documents',
    entriesIcon: PillIcon,
    emptyTitle: t('medicinesPage.labels.emptyMessage'),
    emptyDescription: t('medicinesPage.labels.emptyDescription'),
    emptyIcon: PillIcon,
    searchPlaceholder: t('medicinesPage.labels.searchPlaceholder')
  };

  const medicineDialog: MedicineDialogState = {
    isOpen: isMedicineDialogOpen,
    medicine: medicineDialogTarget,
    openCreate: openMedicineDialogCreate,
    openEdit: openMedicineDialogEdit,
    close: closeMedicineDialog
  };

  const deleteDialog: DeleteDialogState = {
    isOpen: isDeleteOpen,
    medicine: deleteTarget,
    open: handleDelete,
    close: closeDeleteDialog,
    confirm: confirmDelete
  };

  return {
    columns: columnsWithActions,
    data,
    tabs,
    action,
    rowActions,
    labels,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange,
    onSearchChange: props.onSearchChange,
    medicineDialog,
    deleteDialog
  };
}
