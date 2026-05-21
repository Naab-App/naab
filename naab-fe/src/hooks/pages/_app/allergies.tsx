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
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { getTrimmedName } from '@/utils/common/trimmed-string';

interface AllergyRow {
  id: string;
  name: string;
  description: string | null;
  dangerLevel: DangerLevel;
}

interface AllergiesPropsHook {
  allergiesData: AllergyListItem[];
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

interface AllergyDialogState {
  isOpen: boolean;
  isEditMode: boolean;
  isSubmitting: boolean;
  selectedAllergy: AllergyRow | null;
  form: ReturnType<typeof useAppForm<AllergyFormSchema>>;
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

  const data: AllergyRow[] = useMemo(
    () =>
      props.allergiesData.map((a) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        dangerLevel: a.dangerLevel
      })),
    [props.allergiesData]
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAllergy, setSelectedAllergy] = useState<AllergyRow | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<AllergyRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const deleteInFlightRef = useRef(false);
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

  const form = useAppForm<AllergyFormSchema>({
    defaultValues: getInitialFormValues(),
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
    if (permissions.isPermissionsReady && !canCreateAllergies) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    setSelectedAllergy(null);
    form.reset(getInitialFormValues());
    setIsDialogOpen(true);
  }, [canCreateAllergies, form, permissions.isPermissionsReady, t]);

  const openEditDialog = useCallback(
    (allergy: AllergyRow) => {
      if (permissions.isPermissionsReady && !canUpdateAllergies) {
        toast.error(t('errors.permissionDenied'));

        return;
      }

      setSelectedAllergy(allergy);
      form.reset(getFormValuesFromAllergy(allergy));
      setIsDialogOpen(true);
    },
    [canUpdateAllergies, form, permissions.isPermissionsReady, t]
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
    if (permissions.isPermissionsReady) {
      const canSubmit = selectedAllergy
        ? canUpdateAllergies
        : canCreateAllergies;
      if (!canSubmit) {
        toast.error(t('errors.permissionDenied'));

        return;
      }
    }

    const payload = {
      name: values.name.trim(),
      dangerLevel: values.dangerLevel,
      description: getTrimmedName(values.description)
    };

    try {
      if (selectedAllergy) {
        const nameChanged = payload.name.trim() !== selectedAllergy.name.trim();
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

  const handleDelete = useCallback(
    (allergy: AllergyRow) => {
      if (permissions.isPermissionsReady && !canDeleteAllergies) {
        toast.error(t('errors.permissionDenied'));

        return;
      }

      setDeleteTarget(allergy);
      setIsDeleteOpen(true);
    },
    [canDeleteAllergies, permissions.isPermissionsReady, t]
  );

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
    if (isDeletingAllergy || deleteInFlightRef.current) return;
    if (permissions.isPermissionsReady && !canDeleteAllergies) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    deleteInFlightRef.current = true;
    closeDeleteDialog();
    void (async () => {
      try {
        await deleteAllergyMutation.mutateAsync(deleteTarget.id);
        void toast.success(t('allergies.toast.deleted'));
      } catch (error) {
        handleError(error, { forceToast: true });
      } finally {
        deleteInFlightRef.current = false;
      }
    })();
  }, [
    closeDeleteDialog,
    canDeleteAllergies,
    deleteAllergyMutation,
    deleteTarget,
    isDeletingAllergy,
    permissions.isPermissionsReady,
    t
  ]);

  const actionsColumn: ColumnDef<AllergyRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end', filterable: false }
  };

  const columns: ColumnDef<AllergyRow>[] = canUseAllergyRowActions
    ? [...props.columns, actionsColumn]
    : props.columns;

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

  const allergyDialogState: AllergyDialogState = {
    isOpen: isDialogOpen,
    isEditMode: selectedAllergy !== null,
    isSubmitting: isSavingAllergy,
    selectedAllergy,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    onSubmit
  };

  const deleteDialogState: DeleteDialogState = {
    isOpen: isDeleteOpen,
    isDeleting: isDeletingAllergy,
    allergy: deleteTarget,
    open: handleDelete,
    close: closeDeleteDialog,
    confirm: confirmDelete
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
    allergyDialog: allergyDialogState,
    deleteDialog: deleteDialogState
  };
}
