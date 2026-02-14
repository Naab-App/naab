import { useCallback, useMemo, useState } from 'react';

import {
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';

import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { AllergyResponse, DangerLevel } from '@/api/allergies';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { getApiErrorMessage, handleApiError } from '@/utils/common/handle-api-error';
import { zodResolver } from '@hookform/resolvers/zod';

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
    name: z
      .string()
      .min(1, t('allergies.addAllergyDialog.nameLabel'))
      .max(100),
    dangerLevel: z.enum(['danger', 'normal']),
    description: z.string().max(500).optional().nullable(),
  });
}

export type AllergyFormSchema = z.infer<ReturnType<typeof createAllergyFormSchema>>;

interface AllergyDialogState {
  isOpen: boolean;
  isEditMode: boolean;
  isSubmitting: boolean;
  selectedAllergy: AllergyRow | null;
  form: ReturnType<typeof useForm<AllergyFormSchema>>;
  openCreateDialog: () => void;
  openEditDialog: (allergy: AllergyRow) => void;
  closeDialog: () => void;
  onSubmit: () => void;
}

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
    description: '',
  };
}

function getFormValuesFromAllergy(allergy: AllergyRow): AllergyFormSchema {
  return {
    name: allergy.name,
    dangerLevel: allergy.dangerLevel,
    description: allergy.description ?? '',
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
              (a.description && a.description.toLowerCase().includes(searchLower))
            );
          }
          return true;
        })
        .map((a) => ({
          id: a.id,
          name: a.name,
          description: a.description,
          dangerLevel: a.dangerLevel,
        })),
    [params.allergiesData, params.search]
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAllergy, setSelectedAllergy] = useState<AllergyRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AllergyRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const formSchema = useMemo(() => createAllergyFormSchema(t), [t]);

  const form = useForm<AllergyFormSchema>({
    defaultValues: getInitialFormValues(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const createAllergyMutation = api.allergies.hooks.useCreateAllergy();

  const updateAllergyMutation = api.allergies.hooks.useUpdateAllergy();

  const deleteAllergyMutation = api.allergies.hooks.useDeleteAllergy({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const openCreateDialog = useCallback(() => {
    setSelectedAllergy(null);
    form.reset(getInitialFormValues());
    setIsDialogOpen(true);
  }, [form]);

  const openEditDialog = useCallback(
    (allergy: AllergyRow) => {
      setSelectedAllergy(allergy);
      form.reset(getFormValuesFromAllergy(allergy));
      setIsDialogOpen(true);
    },
    [form]
  );

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    const payload = {
      name: values.name.trim(),
      dangerLevel: values.dangerLevel,
      description: values.description || null,
    };

    closeDialog();

    if (selectedAllergy) {
      updateAllergyMutation.mutate(
        { allergyId: selectedAllergy.id, body: payload },
        {
          onSuccess: () => toast.success(t('allergies.toast.updated')),
          onError: (error) => handleApiError(error),
        }
      );
    } else {
      createAllergyMutation.mutate(payload, {
        onSuccess: () => toast.success(t('allergies.toast.created')),
        onError: (error) => handleApiError(error),
      });
    }
  });

  const handleEdit = useCallback(
    (allergy: AllergyRow) => {
      if (!canUpdateAllergies) return;
      openEditDialog(allergy);
    },
    [canUpdateAllergies, openEditDialog]
  );

  const handleDelete = useCallback(
    (allergy: AllergyRow) => {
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

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    closeDeleteDialog();
    deleteAllergyMutation.mutate(deleteTarget.id, {
      onSuccess: () => toast.success(t('allergies.toast.deleted')),
    });
  }, [deleteTarget, deleteAllergyMutation, t, closeDeleteDialog]);

  const baseColumns: ColumnDef<AllergyRow>[] = [
    {
      accessorKey: 'name',
      header: t('allergies.columns.name'),
      cell: (info) => (
        <span className="font-medium text-text-primary">{info.getValue<string>()}</span>
      ),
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
      },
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
      },
    },
  ];

  const actionsColumn: ColumnDef<AllergyRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' }
  };

  const columns: ColumnDef<AllergyRow>[] =
    canUpdateAllergies || canDeleteAllergies
      ? [...baseColumns, actionsColumn]
      : baseColumns;

  const tabs: DataTableTabsConfig<AllergyRow> = {
    field: 'dangerLevel',
    tabs: [
      { label: t('allergies.tabs.danger'), value: 'danger' },
      { label: t('allergies.tabs.normal'), value: 'normal' },
    ],
  };

  const action: DataTableAction | null = canCreateAllergies
    ? {
        label: t('allergies.action.addAllergy'),
        icon: PlusIcon,
        onClick: openCreateDialog,
        permission: PERMISSIONS.ALLERGIES_CREATE,
      }
    : null;

  const rowActions: DataTableRowActionsConfig<AllergyRow> | undefined = useMemo(
    () =>
      canUpdateAllergies || canDeleteAllergies
        ? {
            mode: 'menu',
            enableRowContextMenu: true,
            menuWidthClassName: 'w-44',
            getActions: (allergy) => [
              ...(canUpdateAllergies
                ? [
                    {
                      key: 'edit',
                      label: t('common.edit'),
                      icon: PencilSimpleIcon,
                      onClick: () => handleEdit(allergy)
                    }
                  ]
                : []),
              ...(canDeleteAllergies
                ? [
                    {
                      key: 'delete',
                      label: t('common.delete'),
                      icon: TrashIcon,
                      destructive: true,
                      onClick: () => handleDelete(allergy)
                    }
                  ]
                : [])
            ]
          }
        : undefined,
    [canDeleteAllergies, canUpdateAllergies, handleDelete, handleEdit, t]
  );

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
    searchPlaceholder: t('allergies.labels.searchPlaceholder'),
  };

  const handleRowClick = useCallback(
    (allergy: AllergyRow) => {
      handleEdit(allergy);
    },
    [handleEdit]
  );

  const allergyDialogState: AllergyDialogState = {
    isOpen: isDialogOpen,
    isEditMode: selectedAllergy !== null,
    isSubmitting: createAllergyMutation.isPending || updateAllergyMutation.isPending,
    selectedAllergy,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    onSubmit,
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
    confirm: confirmDelete,
  };

  const filterFields: FilterFieldDefinition[] = [
    { id: 'name', label: t('allergies.columns.name'), type: 'string' },
    {
      id: 'dangerLevel',
      label: t('allergies.columns.dangerLevel'),
      type: 'enum',
      options: [
        { label: t('allergies.dangerLevel.danger'), value: 'danger' },
        { label: t('allergies.dangerLevel.normal'), value: 'normal' }
      ]
    },
    {
      id: 'description',
      label: t('allergies.columns.description'),
      type: 'string'
    }
  ];

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    filterFields,
    isFetching: params.isFetching ?? false,
    tabFilter: params.tabFilter ?? 'all',
    handleTabFilterChange: params.onTabFilterChange,
    handleRowClick: canUpdateAllergies ? handleRowClick : undefined,
    onSearchChange: params.onSearchChange,
    allergyDialog: allergyDialogState,
    deleteDialog: deleteDialogState,
  };
}
