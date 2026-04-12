import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { PrescriptionTemplateResponse } from '@/api/prescription-templates/types';
import type { PrescriptionTabFilter } from '@/schemas/routes/_app/prescriptions';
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
import { usePermissions } from '@/hooks/common/use-permissions';
import { useEntityActions } from '@/hooks/core/entity-actions';
import { handleApiError } from '@/utils/common/handle-api-error';

export interface TemplateRow {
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

interface UsePrescriptionTemplatesOptions {
  templatesData: PrescriptionTemplateResponse[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter?: PrescriptionTabFilter;
  onTabFilterChange?: (value: PrescriptionTabFilter) => void;
  onSearchChange?: (value: string) => void;
}

interface TemplateDialogState {
  isOpen: boolean;
  template: TemplateRow | null;
  openCreate: () => void;
  openEdit: (template: TemplateRow) => void;
  close: () => void;
}

interface DeleteDialogState {
  isOpen: boolean;
  template: TemplateRow | null;
  open: (template: TemplateRow) => void;
  close: () => void;
  confirm: () => void;
}

export type PrescriptionTemplatesHook = ReturnType<
  typeof usePrescriptionTemplates
>;

export function usePrescriptionTemplates(
  options: UsePrescriptionTemplatesOptions
) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(PERMISSIONS.MEDICINES_CREATE);
  const canDelete = hasPermission(PERMISSIONS.MEDICINES_DELETE);
  const canEdit = hasPermission(PERMISSIONS.MEDICINES_UPDATE);

  const data: TemplateRow[] = useMemo(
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

  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [templateDialogTarget, setTemplateDialogTarget] =
    useState<TemplateRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TemplateRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const deleteMutation = api.prescriptionTemplates.hooks.useDeleteTemplate({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const openTemplateDialogCreate = useCallback(() => {
    setTemplateDialogTarget(null);
    setIsTemplateDialogOpen(true);
  }, []);

  const openTemplateDialogEdit = useCallback((template: TemplateRow) => {
    setTemplateDialogTarget(template);
    setIsTemplateDialogOpen(true);
  }, []);

  const closeTemplateDialog = useCallback(() => {
    setIsTemplateDialogOpen(false);
    setTimeout(() => {
      setTemplateDialogTarget(null);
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
      onSuccess: () => toast.success(t('prescriptionsPage.toast.deleted'))
    });
  }, [deleteTarget, deleteMutation, t, closeDeleteDialog]);

  const handleDelete = useCallback((template: TemplateRow) => {
    setDeleteTarget(template);
    setIsDeleteOpen(true);
  }, []);

  const handleEdit = useCallback((template: TemplateRow) => {
    openTemplateDialogEdit(template);
  }, [openTemplateDialogEdit]);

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
        onClick: openTemplateDialogCreate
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

  const tabs: DataTableTabsConfig<TemplateRow> = useMemo(
    () => ({
      field: 'medicationCount',
      tabs: [
        { label: t('prescriptionsPage.tabs.single'), value: 'single' },
        { label: t('prescriptionsPage.tabs.multiple'), value: 'multiple' }
      ]
    }),
    [t]
  );

  const labels = {
    allTabLabel: t('prescriptionsPage.tabs.all'),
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

  const templateDialog: TemplateDialogState = {
    isOpen: isTemplateDialogOpen,
    template: templateDialogTarget,
    openCreate: openTemplateDialogCreate,
    openEdit: openTemplateDialogEdit,
    close: closeTemplateDialog
  };

  const deleteDialog: DeleteDialogState = {
    isOpen: isDeleteOpen,
    template: deleteTarget,
    open: handleDelete,
    close: closeDeleteDialog,
    confirm: confirmDelete
  };

  const entityActions = useEntityActions('medicines');

  const handleRowHover = useCallback(
    (template: TemplateRow) => {
      entityActions.prefetch({ id: template.id, name: template.name });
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
    templateDialog,
    deleteDialog
  };
}
