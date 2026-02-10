import { useCallback, useMemo, useState } from 'react';

import {
  DotsThreeVerticalIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import { useForm } from '@tanstack/react-form';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { AllergyResponse, DangerLevel } from '@/api/allergies';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

export interface AllergyRow {
  id: string;
  name: string;
  description: string | null;
  dangerLevel: DangerLevel;
}

interface UseAllergiesParams {
  allergiesData: AllergyResponse[];
  isFetching?: boolean;
  onSearchChange?: (value: string) => void;
  search?: string;
  tabFilter?: AllergyTabFilter;
  onTabFilterChange?: (value: AllergyTabFilter) => void;
}

function createAllergyFormSchema(t: (key: string) => string) {
  return z.object({
    name: z.string().min(1, t('allergies.addAllergyDialog.nameLabel')).max(100),
    dangerLevel: z.enum(['danger', 'normal']),
    description: z.string().max(500).optional().nullable()
  });
}

export type AllergyFormSchema = z.infer<
  ReturnType<typeof createAllergyFormSchema>
>;

export type AllergyDialogState = {
  isOpen: boolean;
  isEditMode: boolean;
  isSubmitting: boolean;
  selectedAllergy: AllergyRow | null;
  form: ReturnType<typeof useForm>;
  openCreateDialog: () => void;
  openEditDialog: (allergy: AllergyRow) => void;
  closeDialog: () => void;
};

interface DeleteDialogState {
  isOpen: boolean;
  isDeleting: boolean;
  allergy: AllergyRow | null;
  open: (allergy: AllergyRow) => void;
  close: () => void;
  confirm: () => void;
}

export type AllergiesHook = ReturnType<typeof useAllergies>;

function getInitialFormValues(): AllergyFormSchema {
  return {
    name: '',
    dangerLevel: 'normal',
    description: ''
  };
}

function getFormValuesFromAllergy(allergy: AllergyRow): AllergyFormSchema {
  return {
    name: allergy.name,
    dangerLevel: allergy.dangerLevel,
    description: allergy.description ?? ''
  };
}

export function useAllergies(params: UseAllergiesParams) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();

  const canCreateAllergies = hasPermission(PERMISSIONS.ALLERGIES_CREATE);
  const canUpdateAllergies = hasPermission(PERMISSIONS.ALLERGIES_UPDATE);
  const canDeleteAllergies = hasPermission(PERMISSIONS.ALLERGIES_DELETE);

  const data: AllergyRow[] = useMemo(
    () =>
      params.allergiesData
        .filter((a) => {
          if (params.search) {
            const searchLower = params.search.toLowerCase();
            return (
              a.name.toLowerCase().includes(searchLower) ||
              a.description?.toLowerCase().includes(searchLower)
            );
          }
          return true;
        })
        .map((a) => ({
          id: a.id,
          name: a.name,
          description: a.description,
          dangerLevel: a.dangerLevel
        })),
    [params.allergiesData, params.search]
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAllergy, setSelectedAllergy] = useState<AllergyRow | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<AllergyRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const formSchema = useMemo(() => createAllergyFormSchema(t), [t]);

  const createAllergyMutation = api.allergies.hooks.useCreateAllergy({
    onSuccess: () => {
      toast.success(t('allergies.toast.created'));
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const updateAllergyMutation = api.allergies.hooks.useUpdateAllergy({
    onSuccess: () => {
      toast.success(t('allergies.toast.updated'));
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const deleteAllergyMutation = api.allergies.hooks.useDeleteAllergy({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const form = useForm({
    defaultValues: getInitialFormValues() as AllergyFormSchema,
    validators: { onSubmit: formSchema },
    onSubmit: async ({ value }) => {
      const payload = {
        name: value.name.trim(),
        dangerLevel: value.dangerLevel,
        description: value.description || null
      };

      if (selectedAllergy) {
        updateAllergyMutation.mutate({
          allergyId: selectedAllergy.id,
          body: payload
        });
      } else {
        createAllergyMutation.mutate(payload);
      }

      closeDialog();
    }
  });

  const openCreateDialog = useCallback(() => {
    setSelectedAllergy(null);
    form.update({ defaultValues: getInitialFormValues() as AllergyFormSchema });
    form.reset();
    setIsDialogOpen(true);
  }, [form]);

  const openEditDialog = useCallback(
    (allergy: AllergyRow) => {
      setSelectedAllergy(allergy);
      form.update({
        defaultValues: getFormValuesFromAllergy(allergy) as AllergyFormSchema
      });
      form.reset();
      setIsDialogOpen(true);
    },
    [form]
  );

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
    setTimeout(() => {
      setSelectedAllergy(null);
      form.update({
        defaultValues: getInitialFormValues() as AllergyFormSchema
      });
      form.reset();
    }, 300);
  }, [form]);

  const handleEditClick = useCallback(
    (allergy: AllergyRow, event: React.MouseEvent) => {
      event.stopPropagation();
      if (!canUpdateAllergies) return;
      openEditDialog(allergy);
    },
    [canUpdateAllergies, openEditDialog]
  );

  const handleDeleteClick = useCallback(
    (allergy: AllergyRow, event: React.MouseEvent) => {
      event.stopPropagation();
      if (!canDeleteAllergies) return;
      setDeleteTarget(allergy);
      setIsDeleteOpen(true);
    },
    [canDeleteAllergies]
  );

  const closeDeleteDialog = useCallback(() => {
    setIsDeleteOpen(false);
    setTimeout(() => {
      setDeleteTarget(null);
    }, 300);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteAllergyMutation.mutateAsync(deleteTarget.id);
      toast.success(t('allergies.toast.deleted'));
      closeDeleteDialog();
    } catch {
      void 0;
    }
  }, [deleteTarget, deleteAllergyMutation, t, closeDeleteDialog]);

  const baseColumns: ColumnDef<AllergyRow>[] = [
    {
      accessorKey: 'name',
      header: t('allergies.columns.name'),
      cell: (info) => (
        <span className="font-medium text-text-primary">
          {info.getValue<string>()}
        </span>
      )
    },
    {
      accessorKey: 'dangerLevel',
      header: t('allergies.columns.dangerLevel'),
      meta: { align: 'center' },
      cell: (info) => {
        const level = info.getValue<DangerLevel>();
        return (
          <Badge variant={level === 'danger' ? 'destructive' : 'secondary'}>
            {t(`allergies.dangerLevel.${level}`)}
          </Badge>
        );
      }
    },
    {
      accessorKey: 'description',
      header: t('allergies.columns.description'),
      cell: (info) => {
        const desc = info.getValue<string | null>();
        return (
          <span className="text-text-secondary truncate max-w-48 block">
            {desc || '—'}
          </span>
        );
      }
    }
  ];

  const actionsColumn: ColumnDef<AllergyRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' },
    cell: (info) => {
      if (!canUpdateAllergies && !canDeleteAllergies) return null;
      const allergy = info.row.original;
      return (
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                className="size-9"
                aria-label={t('common.menu')}
              />
            }
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <DotsThreeVerticalIcon className="size-5" />
          </MenuTrigger>
          <MenuPopup align="end" className="w-44">
            {canUpdateAllergies && (
              <MenuItem
                className="cursor-pointer"
                onClick={(event) => handleEditClick(allergy, event)}
              >
                <PencilSimpleIcon className="size-4" />
                {t('common.edit')}
              </MenuItem>
            )}
            {canDeleteAllergies && (
              <MenuItem
                className="cursor-pointer text-error"
                onClick={(event) => handleDeleteClick(allergy, event)}
              >
                <TrashIcon className="size-4" />
                {t('common.delete')}
              </MenuItem>
            )}
          </MenuPopup>
        </Menu>
      );
    }
  };

  const columns: ColumnDef<AllergyRow>[] =
    canUpdateAllergies || canDeleteAllergies
      ? [...baseColumns, actionsColumn]
      : baseColumns;

  const tabs: DataTableTabsConfig<AllergyRow> = {
    field: 'dangerLevel',
    tabs: [
      { label: t('allergies.tabs.danger'), value: 'danger' },
      { label: t('allergies.tabs.normal'), value: 'normal' }
    ]
  };

  const customFilterFn = useCallback(
    (item: AllergyRow, filterValue: string) => {
      if (filterValue === 'danger') return item.dangerLevel === 'danger';
      if (filterValue === 'normal') return item.dangerLevel === 'normal';
      return true;
    },
    []
  );

  const action: DataTableAction | null = canCreateAllergies
    ? {
        label: t('allergies.action.addAllergy'),
        icon: PlusIcon,
        onClick: openCreateDialog,
        permission: PERMISSIONS.ALLERGIES_CREATE
      }
    : null;

  const labels = {
    allTabLabel: t('allergies.tabs.all'),
    entriesKey: 'allergies.labels.entries',
    documentsKey: 'allergies.labels.documents',
    entriesIcon: WarningDiamondIcon,
    previousLabel: t('allergies.labels.previous'),
    nextLabel: t('allergies.labels.next'),
    emptyTitle: t('allergies.labels.emptyMessage'),
    emptyDescription: t('allergies.labels.emptyDescription'),
    emptyIcon: WarningDiamondIcon,
    searchPlaceholder: t('allergies.labels.searchPlaceholder')
  };

  const handleRowClick = useCallback(
    (allergy: AllergyRow) => {
      if (!canUpdateAllergies) return;
      openEditDialog(allergy);
    },
    [canUpdateAllergies, openEditDialog]
  );

  const allergyDialogState = {
    isOpen: isDialogOpen,
    isEditMode: selectedAllergy !== null,
    isSubmitting:
      createAllergyMutation.isPending || updateAllergyMutation.isPending,
    selectedAllergy,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog
  };

  const deleteDialogState: DeleteDialogState = {
    isOpen: isDeleteOpen,
    isDeleting: deleteAllergyMutation.isPending,
    allergy: deleteTarget,
    open: (allergy) => {
      setDeleteTarget(allergy);
      setIsDeleteOpen(true);
    },
    close: closeDeleteDialog,
    confirm: confirmDelete
  };

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    customFilterFn,
    isFetching: params.isFetching ?? false,
    tabFilter: params.tabFilter ?? 'all',
    handleTabFilterChange: params.onTabFilterChange,
    handleRowClick,
    onSearchChange: params.onSearchChange,
    allergyDialog: allergyDialogState,
    deleteDialog: deleteDialogState
  };
}
