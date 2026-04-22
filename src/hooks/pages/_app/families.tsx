import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api as convexApi } from '@/lib/convex/api';
import type { ConvexFamilyDto } from '@/lib/convex/api';
import { queryFamily } from '@/lib/convex/family-helpers';
import { handleConvexError } from '@/lib/convex/errors';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PencilSimpleIcon,
  PlusIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useMutation } from 'convex/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { TruncateText } from '@/components/common/truncate-text';
import { getApiErrorMessage, handleApiError } from '@/utils/common/handle-api-error';

export interface FamilyRow {
  id: string;
  name: string;
  headPatientId: string | null;
  headPatientName: string | null;
  memberCount: number;
}

interface UseFamiliesOptions {
  familiesData: ConvexFamilyDto[];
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
  const createFamilyMutation = useMutation(convexApi.families.create);
  const updateFamilyMutation = useMutation(convexApi.families.update);
  const deleteFamilyMutation = useMutation(convexApi.families.remove);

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

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = { name: values.name.trim() };
    const family = selectedFamily;

    closeDialog();

    try {
      if (family) {
        await updateFamilyMutation({
          familyId: family.id,
          name: payload.name
        });
        toast.success(t('families.toast.updated'));
      } else {
        await createFamilyMutation({ name: payload.name });
        toast.success(t('families.toast.created'));
      }
    } catch (error) {
      handleConvexError(error, { onUnknown: (unknown) => handleApiError(unknown) });
    }
  });

  const handleEdit = useCallback(
    (row: FamilyRow) => {
      openEditDialog(row);
    },
    [openEditDialog]
  );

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
      await deleteFamilyMutation({ familyId: target.id });
      toast.success(t('families.toast.deleted'));
    } catch (error) {
      handleConvexError(error, {
        onUnknown: (unknown) => toast.error(getApiErrorMessage(unknown))
      });
    }
  }, [closeDeleteDialog, deleteFamilyMutation, deleteTarget, t]);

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
  ];

  const actionsColumn: ColumnDef<FamilyRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' }
  };

  const columns: ColumnDef<FamilyRow>[] = [...baseColumns, actionsColumn];

  const tabs: DataTableTabsConfig<FamilyRow> = {
    field: 'memberCount',
    tabs: [
      { label: t('families.tabs.single'), value: 'single' },
      { label: t('families.tabs.multiple'), value: 'multiple' }
    ]
  };

  const action: DataTableAction = {
    label: t('families.action.addFamily'),
    icon: PlusIcon,
    onClick: openCreateDialog
  };

  const rowActions = useMemo(
    () => ({
      mode: 'menu' as const,
      enableRowContextMenu: true,
      menuWidthClassName: 'w-44',
      getActions: (family: FamilyRow) => [
        {
          key: 'edit',
          label: t('common.edit'),
          icon: PencilSimpleIcon,
          onClick: () => handleEdit(family)
        }
      ]
    }),
    [handleEdit, t]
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

  const handleRowHover = useCallback((family: FamilyRow) => {
    void queryFamily(family.id).catch(() => undefined);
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
