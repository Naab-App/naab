import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { getFamily } from '@/lib/convex/client-functions';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type { FamilyListItem } from '@/lib/convex/data/families/types';
import {
  getAppErrorMessage,
  handleAppError,
  handleConvexError
} from '@/lib/errors';
import {
  type FamilyFormSchema,
  createFamilyFormSchema
} from '@/schemas/pages/_app/families/family-dialog';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PencilSimpleIcon,
  PlusIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';

export interface FamilyRow {
  id: string;
  name: string;
  headPatientId: string | null;
  headPatientName: string | null;
  memberCount: number;
}

interface FamiliesPropsHook {
  familiesData: FamilyListItem[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: FamilyTabFilter;
  onTabFilterChange: (value: FamilyTabFilter) => void;
}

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

export function useFamilies(props: FamiliesPropsHook) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const createFamilyMutation = familiesHooks.useCreateFamily();
  const updateFamilyMutation = familiesHooks.useUpdateFamily();
  const deleteFamilyMutation = familiesHooks.useDeleteFamily();

  const canReadFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_READ);
  const canCreateFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_CREATE);
  const canUpdateFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_UPDATE);
  const canDeleteFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_DELETE);

  const familyFormPermissionToastShownRef = useRef(false);
  const deletePermissionToastShownRef = useRef(false);
  const detailsPermissionToastShownRef = useRef(false);

  const data: FamilyRow[] = useMemo(
    () =>
      props.familiesData.map((f) => ({
        id: f.id,
        name: f.name,
        headPatientId: f.headPatientId,
        headPatientName: f.headPatientName,
        memberCount: f.memberCount
      })),
    [props.familiesData]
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

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
    setTimeout(() => {
      setSelectedFamily(null);
    }, 300);
  }, []);

  const openCreateDialog = useCallback(() => {
    if (!canCreateFamilies) {
      return;
    }
    setSelectedFamily(null);
    form.reset(getInitialFormValues());
    setIsDialogOpen(true);
  }, [canCreateFamilies, form]);

  const openEditDialog = useCallback(
    (family: FamilyRow) => {
      if (!canUpdateFamilies) {
        return;
      }
      setSelectedFamily(family);
      form.reset(getFormValuesFromFamily(family));
      setIsDialogOpen(true);
    },
    [canUpdateFamilies, form]
  );

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = { name: values.name.trim() };
    const family = selectedFamily;

    try {
      if (family) {
        await updateFamilyMutation.mutateAsync({
          familyId: family.id,
          body: { name: payload.name }
        });
        toast.success(t('families.toast.updated'));
      } else {
        await createFamilyMutation.mutateAsync({ name: payload.name });
        toast.success(t('families.toast.created'));
      }
      closeDialog();
    } catch (error) {
      handleConvexError(error, {
        onUnknown: (unknown) => handleAppError(unknown)
      });
    }
  });

  useEffect(() => {
    if (!isDialogOpen) {
      familyFormPermissionToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    const isEditMode = selectedFamily !== null;
    const allowed = isEditMode ? canUpdateFamilies : canCreateFamilies;
    if (allowed) {
      familyFormPermissionToastShownRef.current = false;

      return;
    }
    closeDialog();
    if (!familyFormPermissionToastShownRef.current) {
      familyFormPermissionToastShownRef.current = true;
      toast.error(t('families.dialog.permissionLostToast'));
    }
  }, [
    canCreateFamilies,
    canUpdateFamilies,
    closeDialog,
    isDialogOpen,
    permissions.isPermissionsReady,
    selectedFamily,
    t
  ]);

  const closeDeleteDialog = useCallback(() => {
    setIsDeleteOpen(false);
    setTimeout(() => {
      setDeleteTarget(null);
    }, 300);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    closeDeleteDialog();
    try {
      await deleteFamilyMutation.mutateAsync(target.id);
      toast.success(t('families.toast.deleted'));
    } catch (error) {
      handleConvexError(error, {
        onUnknown: (unknown) => toast.error(getAppErrorMessage(unknown))
      });
    }
  }, [closeDeleteDialog, deleteFamilyMutation, deleteTarget, t]);

  useEffect(() => {
    if (!isDeleteOpen) {
      deletePermissionToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady || canDeleteFamilies) {
      if (canDeleteFamilies) {
        deletePermissionToastShownRef.current = false;
      }

      return;
    }
    closeDeleteDialog();
    if (!deletePermissionToastShownRef.current) {
      deletePermissionToastShownRef.current = true;
      toast.error(t('families.dialog.permissionLostToast'));
    }
  }, [
    canDeleteFamilies,
    closeDeleteDialog,
    isDeleteOpen,
    permissions.isPermissionsReady,
    t
  ]);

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

  useEffect(() => {
    if (!isDetailsOpen) {
      detailsPermissionToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady || canReadFamilies) {
      if (canReadFamilies) {
        detailsPermissionToastShownRef.current = false;
      }

      return;
    }
    closeDetailsDialog();
    if (!detailsPermissionToastShownRef.current) {
      detailsPermissionToastShownRef.current = true;
      toast.error(t('errors.permissionDenied'));
    }
  }, [
    canReadFamilies,
    closeDetailsDialog,
    isDetailsOpen,
    permissions.isPermissionsReady,
    t
  ]);

  const baseColumns: ColumnDef<FamilyRow>[] = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: t('families.columns.name'),
        cell: (info) => (
          <TruncateText className="font-medium text-text-primary">
            {info.getValue<string>()}
          </TruncateText>
        )
      },
      {
        accessorKey: 'headPatientName',
        header: t('families.columns.headPatient'),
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
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-text-secondary">{info.getValue<number>()}</span>
        )
      }
    ],
    [t]
  );

  const columns: ColumnDef<FamilyRow>[] = useMemo(() => {
    if (!canUpdateFamilies) {
      return baseColumns;
    }
    const actionsColumn: ColumnDef<FamilyRow> = {
      id: 'actions',
      header: '',
      meta: { actionsWidth: 48, align: 'end' }
    };

    return [...baseColumns, actionsColumn];
  }, [baseColumns, canUpdateFamilies]);

  const tabs: DataTableTabsConfig<FamilyRow> = {
    field: 'memberCount',
    tabs: [
      { label: t('families.tabs.outstanding'), value: 'outstanding' },
      { label: t('families.tabs.upcoming'), value: 'upcoming' },
      { label: t('families.tabs.noMembers'), value: 'noMembers' }
    ]
  };

  const action = useMemo<DataTableAction>(
    () => ({
      label: t('families.action.addFamily'),
      icon: PlusIcon,
      onClick: openCreateDialog
    }),
    [openCreateDialog, t]
  );

  const rowActions = useMemo(() => {
    if (!canUpdateFamilies) {
      return undefined;
    }

    return {
      mode: 'menu' as const,
      enableRowContextMenu: true,
      menuWidthClassName: 'w-44',
      actionsColumnWidth: 48,
      getActions: (family: FamilyRow) => [
        {
          key: 'edit',
          label: t('common.edit'),
          icon: PencilSimpleIcon,
          permission: { permission: PERMISSIONS.FAMILIES_UPDATE },
          onClick: () => openEditDialog(family)
        }
      ]
    };
  }, [canUpdateFamilies, openEditDialog, t]);

  const labels = {
    allTabLabel: t('families.tabs.all'),
    entriesKey: 'families.labels.entries',
    documentsKey: 'families.labels.documents',
    entriesIcon: UsersFourIcon,
    emptyTitle: t('families.labels.emptyMessage'),
    emptyDescription: t('families.labels.emptyDescription'),
    emptyIcon: UsersFourIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.families')
  };

  const handleRowClick = useCallback(
    (family: FamilyRow) => {
      if (!canReadFamilies) {
        return;
      }
      openDetailsDialog(family.id);
    },
    [canReadFamilies, openDetailsDialog]
  );

  const handleRowHover = useCallback((family: FamilyRow) => {
    void getFamily(family.id).catch(() => undefined);
  }, []);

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
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange,
    handleRowClick,
    handleRowHover,
    canReadFamilies,
    familyDialog: familyDialogState,
    deleteDialog: deleteDialogState,
    detailsDialog: detailsDialogState
  };
}
