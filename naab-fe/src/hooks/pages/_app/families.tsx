import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type { FamilyListItem } from '@/lib/convex/data/families/types';
import { handleError } from '@/lib/errors';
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
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useFamilyDetailPreload } from '@/hooks/pages/_app/families/family-detail-preload';

interface FamiliesPropsHook {
  familiesData: FamilyListItem[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: FamilyTabFilter;
  onTabFilterChange: (value: FamilyTabFilter) => void;
  columns: ColumnDef<FamilyListItem>[];
}

export function buildFamiliesColumns(
  t: TFunction
): ColumnDef<FamilyListItem>[] {
  return [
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
      meta: { align: 'center', filterType: 'number' },
      cell: (info) => (
        <span className="text-text-secondary">{info.getValue<number>()}</span>
      )
    }
  ];
}

export type FamiliesHook = ReturnType<typeof useFamilies>;

const EMPTY_FAMILY_FORM: FamilyFormSchema = { name: '' };

export function useFamilies(props: FamiliesPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const permissions = usePermissions();
  const familyDetailPreload = useFamilyDetailPreload();
  const createFamilyMutation = familiesHooks.useCreateFamily();
  const updateFamilyMutation = familiesHooks.useUpdateFamily();

  const canReadFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_READ);
  const canCreateFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_CREATE);
  const canUpdateFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_UPDATE);

  const permissionCloseToastShownRef = useRef(false);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingFamilyId, setEditingFamilyId] = useState<string | null>(null);

  const isEditMode = editingFamilyId !== null;
  const hasRequiredPermission = isEditMode
    ? canUpdateFamilies
    : canCreateFamilies;

  const formSchema = useMemo(() => createFamilyFormSchema(t), [t]);

  const form = useForm<FamilyFormSchema>({
    defaultValues: EMPTY_FAMILY_FORM,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
    setTimeout(() => {
      setEditingFamilyId(null);
    }, 300);
  }, []);

  const openCreateDialog = useCallback(() => {
    if (!canCreateFamilies) {
      return;
    }
    setEditingFamilyId(null);
    form.reset(EMPTY_FAMILY_FORM);
    setIsDialogOpen(true);
  }, [canCreateFamilies, form]);

  const openEditDialog = useCallback(
    (family: FamilyListItem) => {
      if (!canUpdateFamilies) {
        return;
      }
      setEditingFamilyId(family.id);
      form.reset({ name: family.name });
      setIsDialogOpen(true);
    },
    [canUpdateFamilies, form]
  );

  const onSubmit = form.handleSubmit((values) => {
    const name = values.name.trim();
    const familyId = editingFamilyId;

    closeDialog();

    if (familyId) {
      updateFamilyMutation.mutate(
        {
          familyId,
          body: { name }
        },
        {
          onSuccess: () => {
            toast.success(t('families.toast.updated'));
          },
          onError: (error) => handleError(error, { forceToast: true })
        }
      );

      return;
    }

    createFamilyMutation.mutate(
      { name },
      {
        onSuccess: () => {
          toast.success(t('families.toast.created'));
        },
        onError: (error) => handleError(error, { forceToast: true })
      }
    );
  });

  useEffect(() => {
    if (!isDialogOpen) {
      permissionCloseToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    if (hasRequiredPermission) {
      permissionCloseToastShownRef.current = false;

      return;
    }

    closeDialog();
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('families.dialog.permissionLostToast'));
    }
  }, [
    closeDialog,
    hasRequiredPermission,
    isDialogOpen,
    permissions.isPermissionsReady,
    t
  ]);

  const columns: ColumnDef<FamilyListItem>[] = useMemo(() => {
    if (!canUpdateFamilies) {
      return props.columns;
    }

    return [
      ...props.columns,
      {
        id: 'actions',
        header: '',
        meta: { actionsWidth: 48, align: 'end', filterable: false }
      }
    ];
  }, [canUpdateFamilies, props.columns]);

  const tabs: DataTableTabsConfig<FamilyListItem> = {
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
      getActions: (family: FamilyListItem) => [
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
    (family: FamilyListItem) => {
      if (!canReadFamilies) {
        return;
      }
      navigate({
        to: '/families/$familyId',
        params: { familyId: family.id }
      });
    },
    [canReadFamilies, navigate]
  );

  const handleRowHover = useCallback(
    (family: FamilyListItem) => {
      if (!canReadFamilies) {
        return;
      }

      familyDetailPreload(family.id);
    },
    [canReadFamilies, familyDetailPreload]
  );

  return {
    columns,
    data: props.familiesData,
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
    familyDialog: {
      isOpen: isDialogOpen,
      isEditMode,
      form,
      closeDialog,
      onSubmit
    }
  };
}
