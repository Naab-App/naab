import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { hooks as allergiesHooks } from '@/lib/convex/data/allergies';
import type {
  AllergyListItem,
  DangerLevel,
  UpdateAllergyRequest
} from '@/lib/convex/data/allergies/types';
import { handleError } from '@/lib/errors';
import {
  type AllergyFormSchema,
  createAllergyFormSchema
} from '@/schemas/pages/_app/allergies/allergy-dialog';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { zodResolver } from '@hookform/resolvers/zod';
import { ALLERGY_DANGER_LEVELS } from '@naab/shared/clinical';
import { ERROR_CODES } from '@naab/shared/errors';
import {
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { getTrimmedName } from '@/utils/common/trimmed-string';

type AllergyRow = AllergyListItem;

interface AllergiesPropsHook {
  allergiesData: AllergyRow[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: AllergyTabFilter;
  onTabFilterChange: (value: AllergyTabFilter) => void;
  columns: ColumnDef<AllergyRow>[];
}

export function buildAllergiesColumns(t: TFunction): ColumnDef<AllergyRow>[] {
  return [
    {
      accessorKey: 'name',
      header: t('allergies.columns.name'),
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
        filterType: 'enum',
        filterOptions: ALLERGY_DANGER_LEVELS.map((value) => ({
          label: t(`allergies.dangerLevel.${value}`),
          value
        }))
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
}

export type AllergiesHook = ReturnType<typeof useAllergies>;

const INITIAL_FORM_VALUES: AllergyFormSchema = {
  name: '',
  dangerLevel: 'normal',
  description: ''
};

function getFormValuesFromAllergy(allergy: AllergyRow): AllergyFormSchema {
  return {
    name: allergy.name,
    dangerLevel: allergy.dangerLevel,
    description: allergy.description ?? ''
  };
}

export function useAllergies(props: AllergiesPropsHook) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const canCreateAllergies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.ALLERGIES_CREATE);
  const canUpdateAllergies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.ALLERGIES_UPDATE);
  const canDeleteAllergies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.ALLERGIES_DELETE);
  const canUseAllergyRowActions = canUpdateAllergies || canDeleteAllergies;

  const data = props.allergiesData;

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAllergy, setSelectedAllergy] = useState<AllergyRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AllergyRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const allergyDuplicateContextRef = useRef<{
    existing: { id: string; name: string }[];
    editingId: string | null;
  }>({ existing: [], editingId: null });

  allergyDuplicateContextRef.current = {
    existing: data.map((a) => ({ id: a.id, name: a.name })),
    editingId: selectedAllergy?.id ?? null
  };

  const formSchema = useMemo(
    () => createAllergyFormSchema(t, () => allergyDuplicateContextRef.current),
    [t]
  );

  const form = useForm<AllergyFormSchema>({
    defaultValues: INITIAL_FORM_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createAllergyMutation = allergiesHooks.useCreateAllergy();
  const updateAllergyMutation = allergiesHooks.useUpdateAllergy();
  const deleteAllergyMutation = allergiesHooks.useDeleteAllergy();
  const isSavingAllergy =
    createAllergyMutation.isPending || updateAllergyMutation.isPending;
  const isDeletingAllergy = deleteAllergyMutation.isPending;

  const openCreateDialog = useCallback(() => {
    setSelectedAllergy(null);
    form.reset(INITIAL_FORM_VALUES);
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

  useEffect(() => {
    if (!permissions.isPermissionsReady || !isDialogOpen) {
      return;
    }

    const canUseCurrentAllergyDialog = selectedAllergy
      ? canUpdateAllergies
      : canCreateAllergies;
    if (canUseCurrentAllergyDialog) {
      return;
    }

    closeDialog();
    toast.error(t('errors.permissionDenied'));
  }, [
    canCreateAllergies,
    canUpdateAllergies,
    closeDialog,
    isDialogOpen,
    permissions.isPermissionsReady,
    selectedAllergy,
    t
  ]);

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      dangerLevel: values.dangerLevel,
      description: getTrimmedName(values.description)
    };

    try {
      if (selectedAllergy) {
        const nameChanged = payload.name !== selectedAllergy.name.trim();
        const nonNameChanged =
          payload.dangerLevel !== selectedAllergy.dangerLevel ||
          payload.description !== (selectedAllergy.description ?? null);

        if (!nameChanged && !nonNameChanged) {
          closeDialog();

          return;
        }

        const updatePayload: UpdateAllergyRequest = {
          ...(nameChanged ? { name: payload.name } : {}),
          dangerLevel: payload.dangerLevel,
          description: payload.description
        };

        if (!nameChanged) {
          closeDialog();
          toast.success(t('allergies.toast.updated'));
          void updateAllergyMutation
            .mutateAsync({
              allergyId: selectedAllergy.id,
              body: updatePayload
            })
            .catch((error) => {
              handleError(error, { forceToast: true });
            });

          return;
        }

        await updateAllergyMutation.mutateAsync({
          allergyId: selectedAllergy.id,
          body: updatePayload
        });
        toast.success(t('allergies.toast.updated'));
      } else {
        await createAllergyMutation.mutateAsync(payload);
        toast.success(t('allergies.toast.created'));
      }
      closeDialog();
    } catch (error) {
      handleError(error, {
        form,
        fieldOverrides: {
          [ERROR_CODES.ALLERGY_ALREADY_ASSIGNED]: 'name'
        }
      });
    }
  });

  const handleDelete = useCallback((allergy: AllergyRow) => {
    setDeleteTarget(allergy);
    setIsDeleteOpen(true);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setIsDeleteOpen(false);
    setTimeout(() => {
      setDeleteTarget(null);
    }, 300);
  }, []);

  useEffect(() => {
    if (
      !permissions.isPermissionsReady ||
      !isDeleteOpen ||
      canDeleteAllergies
    ) {
      return;
    }

    closeDeleteDialog();
    toast.error(t('errors.permissionDenied'));
  }, [
    canDeleteAllergies,
    closeDeleteDialog,
    isDeleteOpen,
    permissions.isPermissionsReady,
    t
  ]);

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;

    const target = deleteTarget;
    closeDeleteDialog();
    void deleteAllergyMutation
      .mutateAsync(target.id)
      .then(() => {
        toast.success(t('allergies.toast.deleted'));
      })
      .catch((error) => {
        handleError(error, { forceToast: true });
      });
  }, [closeDeleteDialog, deleteAllergyMutation, deleteTarget, t]);

  const columns: ColumnDef<AllergyRow>[] = useMemo(() => {
    if (!canUseAllergyRowActions) {
      return props.columns;
    }

    return [
      ...props.columns,
      {
        id: 'actions',
        header: '',
        meta: { align: 'end', filterable: false }
      }
    ];
  }, [canUseAllergyRowActions, props.columns]);

  const tabs: DataTableTabsConfig<AllergyRow> = {
    field: 'dangerLevel',
    tabs: [
      { label: t('allergies.tabs.danger'), value: 'danger' },
      { label: t('allergies.tabs.normal'), value: 'normal' }
    ]
  };

  const action: DataTableAction = {
    label: t('allergies.action.addAllergy'),
    icon: PlusIcon,
    onClick: openCreateDialog
  };

  const rowActions: DataTableRowActionsConfig<AllergyRow> | undefined =
    useMemo(() => {
      if (!canUseAllergyRowActions) {
        return undefined;
      }

      return {
        mode: 'menu',
        enableRowContextMenu: true,
        menuWidthClassName: 'w-44',
        getActions: (allergy) => [
          {
            key: 'edit',
            label: t('common.edit'),
            icon: PencilSimpleIcon,
            permission: { permission: PERMISSIONS.ALLERGIES_UPDATE },
            onClick: () => openEditDialog(allergy)
          },
          {
            key: 'delete',
            label: t('common.delete'),
            icon: TrashIcon,
            destructive: true,
            permission: { permission: PERMISSIONS.ALLERGIES_DELETE },
            onClick: () => handleDelete(allergy)
          }
        ]
      };
    }, [canUseAllergyRowActions, handleDelete, openEditDialog, t]);

  const labels = {
    allTabLabel: t('allergies.tabs.all'),
    entriesKey: 'allergies.labels.entries',
    documentsKey: 'allergies.labels.documents',
    entriesIcon: WarningDiamondIcon,
    emptyTitle: t('allergies.labels.emptyMessage'),
    emptyDescription: t('allergies.labels.emptyDescription'),
    emptyIcon: WarningDiamondIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.allergies')
  };

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    canUpdateAllergies,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange,
    handleRowClick: openEditDialog,
    allergyDialog: {
      isOpen: isDialogOpen,
      isEditMode: selectedAllergy !== null,
      isSubmitting: isSavingAllergy,
      form,
      closeDialog,
      onSubmit,
      openEditDialog
    },
    deleteDialog: {
      isOpen: isDeleteOpen,
      isDeleting: isDeletingAllergy,
      allergy: deleteTarget,
      close: closeDeleteDialog,
      confirm: confirmDelete
    }
  };
}
