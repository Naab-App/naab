import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { TreatmentListResponse } from '@/api/treatments/types';
import {
  type AddTreatmentDialogFormInputSchema,
  type AddTreatmentDialogFormSchema,
  createAddTreatmentFormSchema
} from '@/schemas/pages/_app/treatments/add-treatment-dialog';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircleIcon,
  MinusCircleIcon,
  PencilSimpleIcon,
  PillIcon,
  PlusIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { UseFormReturn } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useEntityActions } from '@/hooks/core/entity-actions';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type TreatmentStatus = 'active' | 'inactive';

interface TreatmentRow {
  id: string;
  name: string;
  price: number;
  color: string;
  isActive: boolean;
  status: TreatmentStatus;
}

interface UseTreatmentsOptions {
  treatmentsData: TreatmentListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter?: TreatmentTabFilter;
  onTabFilterChange?: (value: TreatmentTabFilter) => void;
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

function getRandomColor(): string {
  const hue = Math.floor(Math.random() * 360);
  const saturation = 60 + Math.floor(Math.random() * 25);
  const lightness = 45 + Math.floor(Math.random() * 15);

  return hslToHex(hue, saturation, lightness);
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);

  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);

    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };

  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function getInitialFormValues(): AddTreatmentDialogFormInputSchema {
  return {
    name: '',
    price: '',
    color: getRandomColor(),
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

export function useTreatments(options: UseTreatmentsOptions) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();

  const canReadTreatments = hasPermission(PERMISSIONS.MY_VISITS_READ);
  const canUpdateTreatments = hasPermission(PERMISSIONS.MY_VISITS_UPDATE);

  const data: TreatmentRow[] =
    options.treatmentsData.data?.map((treatment) => {
      const isActive = treatment.isActive ?? true;

      return {
        id: treatment.id,
        name: treatment.name,
        price: parseNumeric(treatment.price),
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

  const createTreatmentMutation = api.treatments.hooks.useCreateTreatment();
  const updateTreatmentMutation = api.treatments.hooks.useUpdateTreatment();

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
  }, []);

  const isSubmitting =
    createTreatmentMutation.isPending || updateTreatmentMutation.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      price: values.price ?? 0,
      color: values.color.toUpperCase(),
      isActive: selectedTreatment ? values.isActive : true
    };

    try {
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
      handleFormApiError(error, form, { name: 'name' as never });
    }
  });

  const handleEdit = useCallback(
    (treatment: TreatmentRow) => {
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
      meta: DATA_TABLE_SKELETONS.text(['62%']),
      cell: (info) => (
        <TruncateText className="font-medium text-text-primary">
          {info.getValue<string>()}
        </TruncateText>
      )
    },
    {
      accessorKey: 'price',
      header: t('treatments.columns.price'),
      meta: DATA_TABLE_SKELETONS.currency(),
      cell: (info) => (
        <span className="text-text-primary">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'color',
      header: t('treatments.columns.color'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.swatch()
      },
      cell: (info) => {
        const color = info.getValue<string>();

        return (
          <span
            className="block size-5 rounded-[0.6rem] border border-black/10"
            style={{ backgroundColor: color }}
            aria-hidden
          />
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('treatments.columns.status'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.badge(['5rem'])
      },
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
    meta: {
      align: 'end',
      ...DATA_TABLE_SKELETONS.iconActions()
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

  const action: DataTableAction | null = canUpdateTreatments
    ? {
        label: t('treatments.action.addTreatment'),
        icon: PlusIcon,
        onClick: openCreateDialog,
        permission: PERMISSIONS.MY_VISITS_UPDATE
      }
    : null;

  const rowActions: DataTableRowActionsConfig<TreatmentRow> | undefined =
    useMemo(
      () =>
        canUpdateTreatments
          ? {
              mode: 'menu',
              enableRowContextMenu: true,
              menuWidthClassName: 'w-44',
              getActions: (treatment) => [
                {
                  key: 'edit',
                  label: t('common.edit'),
                  icon: PencilSimpleIcon,
                  onClick: () => handleEdit(treatment)
                }
              ]
            }
          : undefined,
      [canUpdateTreatments, handleEdit, t]
    );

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
    searchPlaceholder: t('common.dataTable.searchPlaceholders.treatments')
  };

  const handleRowClick = useCallback(
    (treatment: TreatmentRow) => {
      handleEdit(treatment);
    },
    [handleEdit]
  );

  const dialogState: TreatmentDialogState = {
    isOpen: isDialogOpen,
    isEditMode: selectedTreatment !== null,
    isSubmitting,
    selectedTreatment,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    onSubmit
  };

  const entityActions = useEntityActions('treatments');

  const handleRowHover = useCallback(
    (treatment: TreatmentRow) => {
      entityActions.prefetch({ id: treatment.id, name: treatment.name });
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
    handleRowClick:
      canReadTreatments && canUpdateTreatments ? handleRowClick : undefined,
    handleRowHover,
    addTreatmentDialog: dialogState
  };
}
