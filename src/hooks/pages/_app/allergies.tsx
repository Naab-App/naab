import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { AllergyResponse, DangerLevel } from '@/api/allergies/types';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { zodResolver } from '@hookform/resolvers/zod';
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
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useEntityActions } from '@/hooks/core/entity-actions';
import {
  getApiErrorMessage,
  handleApiError
} from '@/utils/common/handle-api-error';

export interface AllergyRow {
  id: string;
  name: string;
  description: string | null;
  dangerLevel: DangerLevel;
}

interface UseAllergiesOptions {
  allergiesData: AllergyResponse[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter?: AllergyTabFilter;
  onTabFilterChange?: (value: AllergyTabFilter) => void;
}

function createAllergyFormSchema(t: (key: string) => string) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, {
        message: t('allergies.addAllergyDialog.validation.nameRequired')
      })
      .max(100, {
        message: t('allergies.addAllergyDialog.validation.nameMax')
      }),
    dangerLevel: z.enum(['danger', 'normal']),
    description: z
      .string()
      .max(500, {
        message: t('allergies.addAllergyDialog.validation.descriptionMax')
      })
      .optional()
      .nullable()
  });
}

export type AllergyFormSchema = z.infer<
  ReturnType<typeof createAllergyFormSchema>
>;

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

export function useAllergies(options: UseAllergiesOptions) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();

  const canCreateAllergies = hasPermission(PERMISSIONS.ALLERGIES_CREATE);
  const canUpdateAllergies = hasPermission(PERMISSIONS.ALLERGIES_UPDATE);
  const canDeleteAllergies = hasPermission(PERMISSIONS.ALLERGIES_DELETE);

  const data: AllergyRow[] = useMemo(
    () =>
      options.allergiesData.map((a) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        dangerLevel: a.dangerLevel
      })),
    [options.allergiesData]
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAllergy, setSelectedAllergy] = useState<AllergyRow | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<AllergyRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const deleteInFlightRef = useRef(false);

  const formSchema = useMemo(() => createAllergyFormSchema(t), [t]);

  const form = useForm<AllergyFormSchema>({
    defaultValues: getInitialFormValues(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createAllergyMutation = api.allergies.hooks.useCreateAllergy();

  const updateAllergyMutation = api.allergies.hooks.useUpdateAllergy();

  const deleteAllergyMutation = api.allergies.hooks.useDeleteAllergy({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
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
      description: values.description || null
    };

    closeDialog();

    if (selectedAllergy) {
      updateAllergyMutation.mutate(
        { allergyId: selectedAllergy.id, body: payload },
        {
          onSuccess: () => toast.success(t('allergies.toast.updated')),
          onError: (error) => handleApiError(error)
        }
      );
    } else {
      createAllergyMutation.mutate(payload, {
        onSuccess: () => toast.success(t('allergies.toast.created')),
        onError: (error) => handleApiError(error)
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
    if (deleteAllergyMutation.isPending || deleteInFlightRef.current) return;

    deleteInFlightRef.current = true;
    closeDeleteDialog();
    deleteAllergyMutation.mutate(deleteTarget.id, {
      onSuccess: () => toast.success(t('allergies.toast.deleted')),
      onSettled: () => {
        deleteInFlightRef.current = false;
      }
    });
  }, [closeDeleteDialog, deleteAllergyMutation, deleteTarget, t]);

  const baseColumns: ColumnDef<AllergyRow>[] = [
    {
      accessorKey: 'name',
      header: t('allergies.columns.name'),
      meta: DATA_TABLE_SKELETONS.text(['62%']),
      cell: (info) => (
        <TruncateText className="font-medium text-text-primary">
          {info.getValue<string>()}
        </TruncateText>
      )
    },
    {
      accessorKey: 'dangerLevel',
      header: t('allergies.columns.dangerLevel'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.badge(['5.5rem'])
      },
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
      meta: DATA_TABLE_SKELETONS.text(['78%']),
      cell: (info) => {
        const desc = info.getValue<string | null>();

        return (
          <TruncateText className="text-text-secondary">
            {desc || '—'}
          </TruncateText>
        );
      }
    }
  ];

  const actionsColumn: ColumnDef<AllergyRow> = {
    id: 'actions',
    header: '',
    meta: {
      align: 'end',
      ...DATA_TABLE_SKELETONS.iconActions()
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

  const action: DataTableAction | null = canCreateAllergies
    ? {
        label: t('allergies.action.addAllergy'),
        icon: PlusIcon,
        onClick: openCreateDialog,
        permission: PERMISSIONS.ALLERGIES_CREATE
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
    searchPlaceholder: t('common.dataTable.searchPlaceholders.allergies')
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
    isSubmitting:
      createAllergyMutation.isPending || updateAllergyMutation.isPending,
    selectedAllergy,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    onSubmit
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

  const entityActions = useEntityActions('allergies');

  const handleRowHover = useCallback(
    (allergy: AllergyRow) => {
      entityActions.prefetch({ id: allergy.id, name: allergy.name });
    },
    [entityActions]
  );

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    isLoading: options.isLoading ?? false,
    isFetching: options.isFetching ?? false,
    tabFilter: options.tabFilter ?? 'all',
    handleTabFilterChange: options.onTabFilterChange,
    handleRowClick: canUpdateAllergies ? handleRowClick : undefined,
    handleRowHover,
    allergyDialog: allergyDialogState,
    deleteDialog: deleteDialogState
  };
}
