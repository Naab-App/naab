import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { FamilyResponse } from '@/api/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PencilSimpleIcon,
  PlusIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import {
  getApiErrorMessage,
  handleApiError
} from '@/utils/common/handle-api-error';

export interface FamilyRow {
  id: string;
  name: string;
  headPatientId: string | null;
  headPatientName: string | null;
  memberCount: number;
}

interface UseFamiliesOptions {
  familiesData: FamilyResponse[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter?: FamilyTabFilter;
  onTabFilterChange?: (value: FamilyTabFilter) => void;
}

function createFamilyFormSchema(t: (key: string) => string) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, {
        message: t('families.dialog.validation.nameRequired')
      })
      .max(100, {
        message: t('families.dialog.validation.nameMax')
      })
  });
}

export type FamilyFormSchema = z.infer<
  ReturnType<typeof createFamilyFormSchema>
>;

interface FamilyDialogState {
  isOpen: boolean;
  isEditMode: boolean;
  selectedFamily: FamilyRow | null;
  form: ReturnType<typeof useForm<FamilyFormSchema>>;
  openCreateDialog: () => void;
  openEditDialog: (family: FamilyRow) => void;
  closeDialog: () => void;
  onSubmit: () => void;
}

interface DeleteDialogState {
  isOpen: boolean;
  family: FamilyRow | null;
  open: (family: FamilyRow) => void;
  close: () => void;
  confirm: () => void;
}

interface FamilyDetailsDialogState {
  isOpen: boolean;
  selectedFamilyId: string | null;
  open: (familyId: string) => void;
  close: () => void;
}

export type FamiliesHook = ReturnType<typeof useFamilies>;

function getInitialFormValues(): FamilyFormSchema {
  return { name: '' };
}

function getFormValuesFromFamily(family: FamilyRow): FamilyFormSchema {
  return { name: family.name };
}

export function useFamilies(options: UseFamiliesOptions) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();
  const queryClient = useQueryClient();

  const canCreateFamilies = hasPermission(PERMISSIONS.FAMILIES_CREATE);
  const canUpdateFamilies = hasPermission(PERMISSIONS.FAMILIES_UPDATE);
  const canDeleteFamilies = hasPermission(PERMISSIONS.FAMILIES_DELETE);

  const data: FamilyRow[] = useMemo(
    () =>
      options.familiesData.map((f) => ({
        id: f.id,
        name: f.name,
        headPatientId: f.headPatientId,
        headPatientName: f.headPatientName,
        memberCount: f.memberCount
      })),
    [options.familiesData]
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedFamily, setSelectedFamily] = useState<FamilyRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FamilyRow | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [detailsFamilyId, setDetailsFamilyId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const formSchema = useMemo(() => createFamilyFormSchema(t), [t]);

  const form = useForm<FamilyFormSchema>({
    defaultValues: getInitialFormValues(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createFamilyMutation = api.families.hooks.useCreateFamily();
  const updateFamilyMutation = api.families.hooks.useUpdateFamily();
  const deleteFamilyMutation = api.families.hooks.useDeleteFamily({
    onSuccess: () => toast.success(t('families.toast.deleted')),
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const openCreateDialog = useCallback(() => {
    setSelectedFamily(null);
    form.reset(getInitialFormValues());
    setIsDialogOpen(true);
  }, [form]);

  const openEditDialog = useCallback(
    (family: FamilyRow) => {
      setSelectedFamily(family);
      form.reset(getFormValuesFromFamily(family));
      setIsDialogOpen(true);
    },
    [form]
  );

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    const payload = { name: values.name.trim() };

    closeDialog();

    if (selectedFamily) {
      updateFamilyMutation.mutate(
        { familyId: selectedFamily.id, body: payload },
        {
          onSuccess: () => toast.success(t('families.toast.updated')),
          onError: (error) => handleApiError(error)
        }
      );
    } else {
      createFamilyMutation.mutate(payload, {
        onSuccess: () => toast.success(t('families.toast.created')),
        onError: (error) => handleApiError(error)
      });
    }
  });

  const handleEdit = useCallback(
    (family: FamilyRow) => {
      if (!canUpdateFamilies) return;
      openEditDialog(family);
    },
    [canUpdateFamilies, openEditDialog]
  );

  const handleDelete = useCallback(
    (family: FamilyRow) => {
      if (!canDeleteFamilies) return;
      setDeleteTarget(family);
      setIsDeleteOpen(true);
    },
    [canDeleteFamilies]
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
    deleteFamilyMutation.mutate(deleteTarget.id);
  }, [deleteTarget, deleteFamilyMutation, closeDeleteDialog]);

  const openDetailsDialog = useCallback((familyId: string) => {
    setDetailsFamilyId(familyId);
    setIsDetailsOpen(true);
  }, []);

  const closeDetailsDialog = useCallback(() => {
    setIsDetailsOpen(false);
    setTimeout(() => {
      setDetailsFamilyId(null);
    }, 300);
  }, []);

  const baseColumns: ColumnDef<FamilyRow>[] = [
    {
      accessorKey: 'name',
      header: t('families.columns.name'),
      meta: DATA_TABLE_SKELETONS.text(['62%']),
      cell: (info) => (
        <TruncateText className="font-medium text-text-primary">
          {info.getValue<string>()}
        </TruncateText>
      )
    },
    {
      accessorKey: 'headPatientName',
      header: t('families.columns.headPatient'),
      meta: DATA_TABLE_SKELETONS.text(['58%']),
      cell: (info) => {
        const name = info.getValue<string | null>();

        return (
          <TruncateText className="text-text-secondary">
            {name || '\u2014'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'memberCount',
      header: t('families.columns.memberCount'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.number()
      },
      cell: (info) => (
        <span className="text-text-secondary">{info.getValue<number>()}</span>
      )
    }
  ];

  const actionsColumn: ColumnDef<FamilyRow> = {
    id: 'actions',
    header: '',
    meta: {
      align: 'end',
      ...DATA_TABLE_SKELETONS.iconActions()
    }
  };

  const columns: ColumnDef<FamilyRow>[] =
    canUpdateFamilies || canDeleteFamilies
      ? [...baseColumns, actionsColumn]
      : baseColumns;

  const tabs: DataTableTabsConfig<FamilyRow> | undefined = undefined;

  const action: DataTableAction | null = canCreateFamilies
    ? {
        label: t('families.action.addFamily'),
        icon: PlusIcon,
        onClick: openCreateDialog,
        permission: PERMISSIONS.FAMILIES_CREATE
      }
    : null;

  const rowActions = useMemo(
    () =>
      canUpdateFamilies || canDeleteFamilies
        ? {
            mode: 'menu' as const,
            enableRowContextMenu: true,
            menuWidthClassName: 'w-44',
            getActions: (family: FamilyRow) => [
              ...(canUpdateFamilies
                ? [
                    {
                      key: 'edit',
                      label: t('common.edit'),
                      icon: PencilSimpleIcon,
                      onClick: () => handleEdit(family)
                    }
                  ]
                : [])
              //   ? [
              //       {
              //         key: 'delete',
              //         label: t('common.delete'),
              //         icon: TrashIcon,
              //         destructive: true,
              //         onClick: () => handleDelete(family)
              //       }
              //     ]
              //   : [])
            ]
          }
        : undefined,
    [canDeleteFamilies, canUpdateFamilies, handleDelete, handleEdit, t]
  );

  const labels = {
    allTabLabel: t('families.tabs.all'),
    entriesKey: 'families.labels.entries',
    documentsKey: 'families.labels.documents',
    entriesIcon: UsersFourIcon,
    previousLabel: t('families.labels.previous'),
    nextLabel: t('families.labels.next'),
    emptyTitle: t('families.labels.emptyMessage'),
    emptyDescription: t('families.labels.emptyDescription'),
    emptyIcon: UsersFourIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.families')
  };

  const handleRowClick = useCallback(
    (family: FamilyRow) => {
      openDetailsDialog(family.id);
    },
    [openDetailsDialog]
  );

  const handleRowHover = useCallback(
    (family: FamilyRow) => {
      void queryClient
        .ensureQueryData(api.families.queryOptions.detail(family.id))
        .catch(() => undefined);
    },
    [queryClient]
  );

  const familyDialogState: FamilyDialogState = {
    isOpen: isDialogOpen,
    isEditMode: selectedFamily !== null,
    selectedFamily,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    onSubmit
  };

  const deleteDialogState: DeleteDialogState = {
    isOpen: isDeleteOpen,
    family: deleteTarget,
    open: (family) => {
      setDeleteTarget(family);
      setIsDeleteOpen(true);
    },
    close: closeDeleteDialog,
    confirm: confirmDelete
  };

  const detailsDialogState: FamilyDetailsDialogState = {
    isOpen: isDetailsOpen,
    selectedFamilyId: detailsFamilyId,
    open: openDetailsDialog,
    close: closeDetailsDialog
  };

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
    handleRowClick,
    handleRowHover,
    familyDialog: familyDialogState,
    deleteDialog: deleteDialogState,
    detailsDialog: detailsDialogState
  };
}
