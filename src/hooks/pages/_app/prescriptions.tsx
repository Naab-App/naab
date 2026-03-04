import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { PrescriptionTemplateResponse } from '@/api/prescription-templates/types';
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
import { handleApiError } from '@/utils/common/handle-api-error';

export interface TemplateRow {
  id: string;
  name: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
  createdAt: string;
  updatedAt: string;
}

interface UsePrescriptionTemplatesOptions {
  templatesData: PrescriptionTemplateResponse[];
  isFetching?: boolean;
  onSearchChange?: (value: string) => void;
  search?: string;
}

interface TemplateDialogState {
  isOpen: boolean;
  close: () => void;
  open: () => void;
}

interface DeleteDialogState {
  isOpen: boolean;
  template: TemplateRow | null;
  open: (template: TemplateRow) => void;
  close: () => void;
  confirm: () => void;
}

interface EditDialogState {
  isOpen: boolean;
  template: TemplateRow | null;
  close: () => void;
}

export type PrescriptionTemplatesHook = ReturnType<
  typeof usePrescriptionTemplates
>;

export function usePrescriptionTemplates(
  options: UsePrescriptionTemplatesOptions
) {
  const { t } = useTranslation();
  const canCreate = true;
  const canDelete = true;
  const canEdit = true;

  const data: TemplateRow[] = useMemo(
    () =>
      options.templatesData
        .filter((tmpl) => {
          if (!options.search) return true;

          const searchLower = options.search.toLowerCase();
          const nameMatch = tmpl.name.toLowerCase().includes(searchLower);
          const drugMatch = tmpl.medications.some((m) =>
            m.drugName.toLowerCase().includes(searchLower)
          );

          return nameMatch || drugMatch;
        })
        .map((tmpl) => {
          const primaryMedication = [...tmpl.medications].sort(
            (a, b) => a.sortOrder - b.sortOrder
          )[0];

          return {
            id: tmpl.id,
            name: tmpl.name,
            dosage: primaryMedication?.dosage ?? null,
            route: primaryMedication?.route ?? null,
            frequency: primaryMedication?.frequency ?? null,
            duration: primaryMedication?.duration ?? null,
            specialInstructions: primaryMedication?.specialInstructions ?? null,
            createdAt: tmpl.createdAt,
            updatedAt: tmpl.updatedAt
          };
        }),
    [options.templatesData, options.search]
  );

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TemplateRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const deleteMutation = api.prescriptionTemplates.hooks.useDeleteTemplate({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const openAddDialog = useCallback(() => {
    setIsAddDialogOpen(true);
  }, []);

  const closeAddDialog = useCallback(() => {
    setIsAddDialogOpen(false);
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
      onSuccess: () => toast.success(t('prescriptionsPage.toast.deleted'))
    });
  }, [deleteTarget, deleteMutation, t, closeDeleteDialog]);

  const handleDelete = useCallback((template: TemplateRow) => {
    setDeleteTarget(template);
    setIsDeleteOpen(true);
  }, []);

  const [editTarget, setEditTarget] = useState<TemplateRow | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const handleEdit = useCallback((template: TemplateRow) => {
    setEditTarget(template);
    setIsEditOpen(true);
  }, []);

  const closeEditDialog = useCallback(() => {
    setIsEditOpen(false);
    setTimeout(() => {
      setEditTarget(null);
    }, 300);
  }, []);

  const columns: ColumnDef<TemplateRow>[] = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: t('prescriptionsPage.columns.name'),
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
        header: t('prescriptionsPage.columns.date'),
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

  const actionsColumn: ColumnDef<TemplateRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' }
  };

  const columnsWithActions: ColumnDef<TemplateRow>[] =
    canEdit || canDelete ? [...columns, actionsColumn] : columns;

  const action: DataTableAction | undefined = canCreate
    ? {
        label: t('prescriptionsPage.action.addPrescription'),
        icon: PlusIcon,
        onClick: openAddDialog
      }
    : undefined;

  const rowActions: DataTableRowActionsConfig<TemplateRow> | undefined =
    useMemo(() => {
      if (!canEdit && !canDelete) return undefined;

      return {
        mode: 'menu' as const,
        enableRowContextMenu: true,
        menuWidthClassName: 'w-44',
        getActions: (template: TemplateRow) => [
          ...(canEdit
            ? [
                {
                  key: 'edit',
                  label: t('common.edit'),
                  icon: PencilSimpleIcon,
                  onClick: () => handleEdit(template)
                }
              ]
            : []),
          ...(canDelete
            ? [
                {
                  key: 'delete',
                  label: t('common.delete'),
                  icon: TrashIcon,
                  destructive: true,
                  onClick: () => handleDelete(template)
                }
              ]
            : [])
        ]
      };
    }, [canEdit, canDelete, handleEdit, handleDelete, t]);

  const labels = {
    entriesKey: 'prescriptionsPage.labels.entries',
    documentsKey: 'prescriptionsPage.labels.documents',
    entriesIcon: PillIcon,
    previousLabel: t('prescriptionsPage.labels.previous'),
    nextLabel: t('prescriptionsPage.labels.next'),
    emptyTitle: t('prescriptionsPage.labels.emptyMessage'),
    emptyDescription: t('prescriptionsPage.labels.emptyDescription'),
    emptyIcon: PillIcon,
    searchPlaceholder: t('prescriptionsPage.labels.searchPlaceholder')
  };

  const addDialog: TemplateDialogState = {
    isOpen: isAddDialogOpen,
    close: closeAddDialog,
    open: openAddDialog
  };

  const deleteDialog: DeleteDialogState = {
    isOpen: isDeleteOpen,
    template: deleteTarget,
    open: handleDelete,
    close: closeDeleteDialog,
    confirm: confirmDelete
  };

  const editDialog: EditDialogState = {
    isOpen: isEditOpen,
    template: editTarget,
    close: closeEditDialog
  };

  return {
    columns: columnsWithActions,
    data,
    action,
    rowActions,
    labels,
    isFetching: options.isFetching ?? false,
    onSearchChange: options.onSearchChange,
    addDialog,
    editDialog,
    deleteDialog
  };
}
