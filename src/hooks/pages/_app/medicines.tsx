import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { PrescriptionTemplateResponse } from '@/api/prescription-templates/types';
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
import { useEntityActions } from '@/hooks/core/entity-actions';
import { handleApiError } from '@/utils/common/handle-api-error';

export interface MedicineRow {
  id: string;
  name: string;
  medicationCount: number;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
  createdAt: string;
  updatedAt: string;
}

interface UseMedicinesOptions {
  templatesData: PrescriptionTemplateResponse[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter?: MedicineTabFilter;
  onTabFilterChange?: (value: MedicineTabFilter) => void;
  onSearchChange?: (value: string) => void;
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

export function useMedicines(options: UseMedicinesOptions) {
  const { t } = useTranslation();

  const data: MedicineRow[] = useMemo(
    () =>
      options.templatesData.map((tmpl) => {
        const primaryMedication = [...tmpl.medications].sort(
          (a, b) => a.sortOrder - b.sortOrder
        )[0];

        return {
          id: tmpl.id,
          name: tmpl.name,
          medicationCount: tmpl.medicationCount,
          dosage: primaryMedication?.dosage ?? null,
          route: primaryMedication?.route ?? null,
          frequency: primaryMedication?.frequency ?? null,
          duration: primaryMedication?.duration ?? null,
          specialInstructions: primaryMedication?.specialInstructions ?? null,
          createdAt: tmpl.createdAt,
          updatedAt: tmpl.updatedAt
        };
      }),
    [options.templatesData]
  );

  const [isMedicineDialogOpen, setIsMedicineDialogOpen] = useState(false);
  const [medicineDialogTarget, setMedicineDialogTarget] =
    useState<MedicineRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MedicineRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const deleteMutation = api.prescriptionTemplates.hooks.useDeleteTemplate({
    onError: (error) => {
      handleApiError(error);
    }
  });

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

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    closeDeleteDialog();
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => toast.success(t('medicinesPage.toast.deleted'))
    });
  }, [deleteTarget, deleteMutation, t, closeDeleteDialog]);

  const handleDelete = useCallback((medicine: MedicineRow) => {
    setDeleteTarget(medicine);
    setIsDeleteOpen(true);
  }, []);

  const handleEdit = useCallback(
    (medicine: MedicineRow) => {
      openMedicineDialogEdit(medicine);
    },
    [openMedicineDialogEdit]
  );

  const columns: ColumnDef<MedicineRow>[] = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: t('medicinesPage.columns.name'),
        cell: (info) => {
          const row = info.row.original;

          return (
            <div className="flex flex-col gap-0.5 min-w-0">
              <TruncateText className="font-medium text-text-primary">
                {row.name}
              </TruncateText>
              {row.specialInstructions && (
                <TruncateText className="text-xs text-text-tertiary">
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
        cell: (info) => info.getValue<string | null>() ?? '—'
      },
      {
        accessorKey: 'route',
        header: t('patientDetail.prescriptions.dialog.route'),
        cell: (info) => info.getValue<string | null>() ?? '—'
      },
      {
        accessorKey: 'frequency',
        header: t('patientDetail.prescriptions.dialog.frequency'),
        cell: (info) => info.getValue<string | null>() ?? '—'
      },
      {
        accessorKey: 'duration',
        header: t('patientDetail.prescriptions.dialog.duration'),
        cell: (info) => info.getValue<string | null>() ?? '—'
      },
      {
        accessorKey: 'updatedAt',
        header: t('medicinesPage.columns.date'),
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

  const actionsColumn: ColumnDef<MedicineRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' }
  };

  const columnsWithActions: ColumnDef<MedicineRow>[] = [
    ...columns,
    actionsColumn
  ];

  const action: DataTableAction = {
    label: t('medicinesPage.action.addMedicine'),
    icon: PlusIcon,
    onClick: openMedicineDialogCreate
  };

  const rowActions: DataTableRowActionsConfig<MedicineRow> = useMemo(
    () => ({
      mode: 'menu' as const,
      enableRowContextMenu: true,
      menuWidthClassName: 'w-44',
      getActions: (medicine: MedicineRow) => [
        {
          key: 'edit',
          label: t('common.edit'),
          icon: PencilSimpleIcon,
          onClick: () => handleEdit(medicine)
        },
        {
          key: 'delete',
          label: t('common.delete'),
          icon: TrashIcon,
          destructive: true,
          onClick: () => handleDelete(medicine)
        }
      ]
    }),
    [handleEdit, handleDelete, t]
  );

  const tabs: DataTableTabsConfig<MedicineRow> = useMemo(
    () => ({
      field: 'medicationCount',
      tabs: [
        { label: t('medicinesPage.tabs.single'), value: 'single' },
        { label: t('medicinesPage.tabs.multiple'), value: 'multiple' }
      ]
    }),
    [t]
  );

  const labels = {
    allTabLabel: t('medicinesPage.tabs.all'),
    entriesKey: 'medicinesPage.labels.entries',
    documentsKey: 'medicinesPage.labels.documents',
    entriesIcon: PillIcon,
    previousLabel: t('medicinesPage.labels.previous'),
    nextLabel: t('medicinesPage.labels.next'),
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

  const entityActions = useEntityActions('medicines');

  const handleRowHover = useCallback(
    (medicine: MedicineRow) => {
      entityActions.prefetch({ id: medicine.id, name: medicine.name });
    },
    [entityActions]
  );

  return {
    columns: columnsWithActions,
    data,
    tabs,
    action,
    rowActions,
    labels,
    isLoading: options.isLoading ?? false,
    isFetching: options.isFetching ?? false,
    tabFilter: options.tabFilter ?? 'all',
    handleTabFilterChange: options.onTabFilterChange,
    onSearchChange: options.onSearchChange,
    handleRowHover,
    medicineDialog,
    deleteDialog
  };
}
