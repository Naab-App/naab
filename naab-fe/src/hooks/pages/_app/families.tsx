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
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useFamilyDetailPreload } from '@/hooks/pages/_app/families/family-detail-preload';

interface FamilyRow {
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
  columns: ColumnDef<FamilyRow>[];
}

export function buildFamiliesColumns(t: TFunction): ColumnDef<FamilyRow>[] {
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

interface FamilyDialogState {
  isOpen: boolean;
  isEditMode: boolean;
  selectedFamily: FamilyRow | null;
  form: ReturnType<typeof useAppForm<FamilyFormSchema>>;
  openCreateDialog: () => void;
  openEditDialog: (family: FamilyRow) => void;
  closeDialog: () => void;
  onSubmit: () => void;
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

  const familyFormPermissionToastShownRef = useRef(false);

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

  const formSchema = useMemo(() => createFamilyFormSchema(t), [t]);

  const form = useAppForm<FamilyFormSchema>({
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

  const onSubmit = form.handleSubmit((values) => {
    const payload = { name: values.name.trim() };
    const family = selectedFamily;

    closeDialog();

    if (family) {
      updateFamilyMutation.mutate(
        {
          familyId: family.id,
          body: { name: payload.name }
        },
        {
          onSuccess: () => {
            toast.success(t('families.toast.updated'));
          },
          onError: (error) =>
            handleError(error, {
              forceToast: true,
              onUnknown: (unknown) => handleError(unknown)
            })
        }
      );

      return;
    }

    createFamilyMutation.mutate(
      { name: payload.name },
      {
        onSuccess: () => {
          toast.success(t('families.toast.created'));
        },
        onError: (error) =>
          handleError(error, {
            forceToast: true,
            onUnknown: (unknown) => handleError(unknown)
          })
      }
    );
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

  const columns: ColumnDef<FamilyRow>[] = useMemo(() => {
    if (!canUpdateFamilies) {
      return props.columns;
    }
    const actionsColumn: ColumnDef<FamilyRow> = {
      id: 'actions',
      header: '',
      meta: { actionsWidth: 48, align: 'end', filterable: false }
    };

    return [...props.columns, actionsColumn];
  }, [canUpdateFamilies, props.columns]);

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
      navigate({
        to: '/families/$familyId',
        params: { familyId: family.id }
      });
    },
    [canReadFamilies, navigate]
  );

  const handleRowHover = useCallback(
    (family: FamilyRow) => {
      if (!canReadFamilies) {
        return;
      }

      familyDetailPreload(family.id);
    },
    [canReadFamilies, familyDetailPreload]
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
    familyDialog: familyDialogState
  };
}
