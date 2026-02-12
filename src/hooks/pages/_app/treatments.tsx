import { useCallback, useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircleIcon,
  DotsThreeVerticalIcon,
  MinusCircleIcon,
  PencilSimpleIcon,
  PillIcon,
  PlusIcon
} from '@phosphor-icons/react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import type { UseFormReturn } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { TreatmentListResponse } from '@/api/treatments';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { PERMISSIONS } from '@/constants/core/permissions';
import { type ServerPaginationConfig, usePermissions } from '@/hooks/common';
import {
  type AddTreatmentDialogFormInputSchema,
  type AddTreatmentDialogFormSchema,
  createAddTreatmentFormSchema
} from '@/schemas/pages/_app/treatments/add-treatment-dialog';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import {
  getApiErrorMessage,
  handleFormApiError
} from '@/utils/common/handle-api-error';

export type TreatmentStatus = 'active' | 'inactive';

interface TreatmentRow {
  id: string;
  name: string;
  price: number;
  color: string;
  isActive: boolean;
  status: TreatmentStatus;
}

interface UseTreatmentsParams {
  treatmentsData: TreatmentListResponse;
  isFetching?: boolean;
  onSearchChange?: (value: string) => void;
  onSortingChange?: (sorting: SortingState) => void;
  initialSorting?: SortingState;
  tabFilter?: TreatmentTabFilter;
  onTabFilterChange?: (value: TreatmentTabFilter) => void;
  serverPagination?: ServerPaginationConfig;
}

interface TreatmentDialogState {
  isOpen: boolean;
  isEditMode: boolean;
  isSubmitting: boolean;
  selectedTreatment: TreatmentRow | null;
  form: UseFormReturn<
    AddTreatmentDialogFormInputSchema,
    unknown,
    AddTreatmentDialogFormSchema
  >;
  openCreateDialog: () => void;
  openEditDialog: (treatment: TreatmentRow) => void;
  closeDialog: () => void;
  onSubmit: () => void;
}

export type TreatmentsHook = ReturnType<typeof useTreatments>;

function getInitialFormValues(): AddTreatmentDialogFormSchema {
  return {
    name: '',
    price: 0,
    color: '#3B82F6',
    isActive: true,
    sortOrder: 0
  };
}

function getFormValuesFromTreatment(
  treatment: TreatmentRow
): AddTreatmentDialogFormSchema {
  return {
    name: treatment.name,
    price: treatment.price,
    color: treatment.color,
    isActive: treatment.isActive,
    sortOrder: 0
  };
}

export function useTreatments(params: UseTreatmentsParams) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();

  const canReadTreatments = hasPermission(PERMISSIONS.VISITS_READ);
  const canUpdateTreatments = hasPermission(PERMISSIONS.VISITS_UPDATE);

  const data: TreatmentRow[] =
    params.treatmentsData.data?.map((treatment) => {
      const isActive = treatment.isActive ?? true;
      return {
        id: treatment.id,
        name: treatment.name,
        price: treatment.price ?? 0,
        color: treatment.color,
        isActive,
        status: isActive ? 'active' : 'inactive'
      };
    }) ?? [];

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTreatment, setSelectedTreatment] =
    useState<TreatmentRow | null>(null);

  const formSchema = useMemo(() => createAddTreatmentFormSchema(t), [t]);

  const form = useForm<
    AddTreatmentDialogFormInputSchema,
    unknown,
    AddTreatmentDialogFormSchema
  >({
    defaultValues: getInitialFormValues(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createTreatmentMutation = api.treatments.hooks.useCreateTreatment({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const updateTreatmentMutation = api.treatments.hooks.useUpdateTreatment({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const openCreateDialog = useCallback(() => {
    setSelectedTreatment(null);
    form.reset(getInitialFormValues());
    setIsDialogOpen(true);
  }, [form]);

  const openEditDialog = useCallback(
    (treatment: TreatmentRow) => {
      setSelectedTreatment(treatment);
      form.reset(getFormValuesFromTreatment(treatment));
      setIsDialogOpen(true);
    },
    [form]
  );

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
    setTimeout(() => {
      setSelectedTreatment(null);
      form.reset(getInitialFormValues());
    }, 300);
  }, [form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const payload = {
        name: values.name.trim(),
        price: values.price,
        color: values.color.toUpperCase(),
        isActive: selectedTreatment ? values.isActive : true
      };

      if (selectedTreatment) {
        await updateTreatmentMutation.mutateAsync({
          treatmentId: selectedTreatment.id,
          body: payload
        });
        toast.success(t('treatments.toasts.updateSuccess'));
      } else {
        await createTreatmentMutation.mutateAsync(payload);
        toast.success(t('treatments.toasts.createSuccess'));
      }

      closeDialog();
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  const handleEditClick = useCallback(
    (treatment: TreatmentRow, event: React.MouseEvent) => {
      event.stopPropagation();
      if (!canUpdateTreatments) {
        return;
      }
      openEditDialog(treatment);
    },
    [canUpdateTreatments, openEditDialog]
  );

  const baseColumns: ColumnDef<TreatmentRow>[] = [
    {
      accessorKey: 'name',
      header: t('treatments.columns.name'),
      cell: (info) => (
        <span className="font-medium text-text-primary">
          {info.getValue<string>()}
        </span>
      )
    },
    {
      accessorKey: 'price',
      header: t('treatments.columns.price'),
      meta: { align: 'center' },
      cell: (info) => (
        <span className="text-text-primary">
          {info.getValue<number>().toLocaleString()}
        </span>
      )
    },
    {
      accessorKey: 'color',
      header: t('treatments.columns.color'),
      meta: { align: 'center' },
      cell: (info) => {
        const color = info.getValue<string>();
        return (
          <span
            className="mx-auto block size-5 rounded-[0.6rem] border border-black/10"
            style={{ backgroundColor: color }}
            aria-hidden
          />
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('treatments.columns.status'),
      meta: { align: 'center' },
      cell: (info) => {
        const treatment = info.row.original;
        return (
          <Badge
            variant={treatment.isActive ? 'success' : 'secondary'}
            icon={
              treatment.isActive ? (
                <CheckCircleIcon weight="bold" />
              ) : (
                <MinusCircleIcon weight="bold" />
              )
            }
            className="uppercase tracking-wide"
          >
            {t(
              treatment.isActive
                ? 'treatments.status.active'
                : 'treatments.status.inactive'
            )}
          </Badge>
        );
      }
    }
  ];

  const actionsColumn: ColumnDef<TreatmentRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' },
    cell: (info) => {
      if (!canUpdateTreatments) {
        return null;
      }
      const treatment = info.row.original;
      return (
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                className="size-9"
                aria-label={t('common.menu')}
              />
            }
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <DotsThreeVerticalIcon className="size-5" />
          </MenuTrigger>
          <MenuPopup align="end" className="w-44">
            <MenuItem
              className="cursor-pointer"
              onClick={(event) => handleEditClick(treatment, event)}
            >
              <PencilSimpleIcon className="size-4" />
              {t('common.edit')}
            </MenuItem>
          </MenuPopup>
        </Menu>
      );
    }
  };

  const columns: ColumnDef<TreatmentRow>[] = canUpdateTreatments
    ? [...baseColumns, actionsColumn]
    : baseColumns;

  const tabs: DataTableTabsConfig<TreatmentRow> = {
    field: 'status',
    tabs: [
      { label: t('treatments.tabs.active'), value: 'active' },
      { label: t('treatments.tabs.inactive'), value: 'inactive' }
    ]
  };

  const customFilterFn = useCallback(
    (item: TreatmentRow, filterValue: string) => {
      if (filterValue === 'active') {
        return item.isActive;
      }
      if (filterValue === 'inactive') {
        return !item.isActive;
      }
      return true;
    },
    []
  );

  const action: DataTableAction | null = canUpdateTreatments
    ? {
        label: t('treatments.action.addTreatment'),
        icon: PlusIcon,
        onClick: openCreateDialog,
        permission: PERMISSIONS.VISITS_UPDATE
      }
    : null;

  const labels = {
    allTabLabel: t('treatments.tabs.all'),
    entriesKey: 'treatments.labels.entries',
    documentsKey: 'treatments.labels.documents',
    entriesIcon: PillIcon,
    previousLabel: t('treatments.labels.previous'),
    nextLabel: t('treatments.labels.next'),
    emptyTitle: t('treatments.labels.emptyTitle'),
    emptyDescription: t('treatments.labels.emptyDescription'),
    emptyIcon: PillIcon,
    searchPlaceholder: t('treatments.labels.searchPlaceholder')
  };

  const handleRowClick = useCallback(
    (treatment: TreatmentRow) => {
      if (!canUpdateTreatments) {
        return;
      }
      openEditDialog(treatment);
    },
    [canUpdateTreatments, openEditDialog]
  );

  const dialogState: TreatmentDialogState = {
    isOpen: isDialogOpen,
    isEditMode: selectedTreatment !== null,
    isSubmitting:
      createTreatmentMutation.isPending || updateTreatmentMutation.isPending,
    selectedTreatment,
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
    labels,
    customFilterFn,
    isFetching: params.isFetching ?? false,
    tabFilter: params.tabFilter ?? 'all',
    handleTabFilterChange: params.onTabFilterChange,
    handleRowClick:
      canReadTreatments && canUpdateTreatments ? handleRowClick : undefined,
    onSearchChange: params.onSearchChange,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting,
    serverPagination: params.serverPagination,
    addTreatmentDialog: dialogState
  };
}
