import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { AllergyResponse, DangerLevel } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type AllergyFormSchema,
  createAllergyFormSchema
} from '@/schemas/pages/_app/allergies/allergy-dialog';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import { ERROR_CODES } from '@shared/errors';
import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { useEntityActions } from '@/hooks/core/entity-actions';

export interface AllergyRow {
  id: string;
  name: string;
  description: string | null;
  dangerLevel: DangerLevel;
}

interface AllergiesPropsHook {
  allergiesData: AllergyResponse[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: AllergyTabFilter;
  onTabFilterChange: (value: AllergyTabFilter) => void;
}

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

export function useAllergies(props:AllergiesPropsHook) {
  const { t } = useTranslation();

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

  const formSchema = useMemo(() => createAllergyFormSchema(t), [t]);

  const form = useForm<AllergyFormSchema>({
    defaultValues: getInitialFormValues(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const createAllergyMutation = useMutation(convexApi.allergies.create);
  const updateAllergyMutation = useMutation(convexApi.allergies.update);
  const deleteAllergyMutation = useMutation(convexApi.allergies.remove);
  const [isSavingAllergy, setIsSavingAllergy] = useState(false);
  const [isDeletingAllergy, setIsDeletingAllergy] = useState(false);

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

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      dangerLevel: values.dangerLevel,
      description: values.description || null
    };

    try {
      if (!activeClinic) {
        throw new Error('No active clinic selected');
      }

      setIsSavingAllergy(true);
      if (selectedAllergy) {
        await updateAllergyMutation({
          clinicId: activeClinic.id,
          allergyId: selectedAllergy.id,
          ...payload
        });
        toast.success(t('allergies.toast.updated'));
      } else {
        await createAllergyMutation({
          clinicId: activeClinic.id,
          ...payload
        });
        toast.success(t('allergies.toast.created'));
      }
      closeDialog();
    } catch (error) {
      handleConvexError(error, {
        form,
        fieldOverrides: {
          [ERROR_CODES.ALLERGY_ALREADY_ASSIGNED]: 'name'
        }
      });
    } finally {
      setIsSavingAllergy(false);
    }
  });

  const handleEdit = useCallback(
    (allergy: AllergyRow) => {
      openEditDialog(allergy);
    },
    [openEditDialog]
  );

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

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    if (isDeletingAllergy || deleteInFlightRef.current) return;

    deleteInFlightRef.current = true;
    closeDeleteDialog();
    setIsDeletingAllergy(true);
    void (async () => {
      try {
        if (!activeClinic) {
          throw new Error('No active clinic selected');
        }

        await deleteAllergyMutation({
          clinicId: activeClinic.id,
          allergyId: deleteTarget.id
        });
        void toast.success(t('allergies.toast.deleted'));
      } catch (error) {
        handleConvexError(error, { forceToast: true });
      } finally {
        setIsDeletingAllergy(false);
        deleteInFlightRef.current = false;
      }
    })();
  }, [
    activeClinic,
    closeDeleteDialog,
    deleteAllergyMutation,
    deleteTarget,
    isDeletingAllergy,
    t
  ]);

  const baseColumns: ColumnDef<AllergyRow>[] = [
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
    meta: { align: 'end' }
  };

  const columns: ColumnDef<AllergyRow>[] = [...baseColumns, actionsColumn];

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

  const rowActions: DataTableRowActionsConfig<AllergyRow> = useMemo(
    () => ({
      mode: 'menu',
      enableRowContextMenu: true,
      menuWidthClassName: 'w-44',
      getActions: (allergy) => [
        {
          key: 'edit',
          label: t('common.edit'),
          icon: PencilSimpleIcon,
          onClick: () => handleEdit(allergy)
        },
        {
          key: 'delete',
          label: t('common.delete'),
          icon: TrashIcon,
          destructive: true,
          onClick: () => handleDelete(allergy)
        }
      ]
    }),
    [handleDelete, handleEdit, t]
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
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange,
    handleRowClick,
    handleRowHover,
    allergyDialog: allergyDialogState,
    deleteDialog: deleteDialogState
  };
}
