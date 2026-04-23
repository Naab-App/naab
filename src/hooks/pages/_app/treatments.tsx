import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { type TreatmentListResponse, api as convexApi } from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type TreatmentFormInputSchema,
  type TreatmentFormSchema,
  createTreatmentFormSchema
} from '@/schemas/pages/_app/treatments/treatment-dialog';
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
import { useMutation, useQuery } from 'convex/react';
import type { UseFormReturn } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { useEntityActions } from '@/hooks/core/entity-actions';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { getTreatmentCreateFormDefaults } from '@/utils/pages/_app/treatments/treatment-create-defaults';

export type TreatmentStatus = 'active' | 'inactive';

export interface TreatmentRow {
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
  tabFilter: TreatmentTabFilter;
  onTabFilterChange: (value: TreatmentTabFilter) => void;
}

interface TreatmentDialogState {
  isOpen: boolean;
  isEditMode: boolean;
  isSubmitting: boolean;
  selectedTreatment: TreatmentRow | null;
  form: UseFormReturn<TreatmentFormInputSchema, unknown, TreatmentFormSchema>;
  openCreateDialog: () => void;
  openEditDialog: (treatment: TreatmentRow) => void;
  closeDialog: () => void;
  onSubmit: () => void;
}

export type TreatmentsHook = ReturnType<typeof useTreatments>;

function getFormValuesFromTreatment(
  treatment: TreatmentRow
): TreatmentFormSchema {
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

  const formSchema = useMemo(() => createTreatmentFormSchema(t), [t]);

  const form = useForm<TreatmentFormInputSchema, unknown, TreatmentFormSchema>({
    defaultValues: getTreatmentCreateFormDefaults(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const createTreatmentMutation = useMutation(convexApi.treatments.create);
  const updateTreatmentMutation = useMutation(convexApi.treatments.update);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openCreateDialog = useCallback(() => {
    setSelectedTreatment(null);
    form.reset(getTreatmentCreateFormDefaults());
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

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      price: values.price ?? 0,
      color: values.color.toUpperCase(),
      isActive: selectedTreatment ? values.isActive : true
    };

    try {
      setIsSubmitting(true);
      if (selectedTreatment) {
        await updateTreatmentMutation({
          ...(activeClinic ? { clinicId: activeClinic.id } : {}),
          treatmentId: selectedTreatment.id,
          ...payload
        });
        toast.success(t('treatments.toasts.updateSuccess'));
      } else {
        await createTreatmentMutation({
          ...(activeClinic ? { clinicId: activeClinic.id } : {}),
          ...payload
        });
        toast.success(t('treatments.toasts.createSuccess'));
      }
      closeDialog();
    } catch (error) {
      handleConvexError(error, { form });
    } finally {
      setIsSubmitting(false);
    }
  });

  const handleEdit = useCallback(
    (treatment: TreatmentRow) => {
      openEditDialog(treatment);
    },
    [openEditDialog]
  );

  const baseColumns: ColumnDef<TreatmentRow>[] = [
    {
      accessorKey: 'name',
      header: t('treatments.columns.name'),
      cell: (info) => (
        <TruncateText className="font-medium text-text-primary">
          {info.getValue<string>()}
        </TruncateText>
      )
    },
    {
      accessorKey: 'price',
      header: t('treatments.columns.price'),
      cell: (info) => (
        <span className="text-text-primary">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'color',
      header: t('treatments.columns.color'),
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
    meta: { align: 'end' }
  };

  const columns: ColumnDef<TreatmentRow>[] = [...baseColumns, actionsColumn];

  const tabs: DataTableTabsConfig<TreatmentRow> = {
    field: 'status',
    tabs: [
      { label: t('treatments.tabs.active'), value: 'active' },
      { label: t('treatments.tabs.inactive'), value: 'inactive' }
    ]
  };

  const action: DataTableAction = {
    label: t('treatments.action.addTreatment'),
    icon: PlusIcon,
    onClick: openCreateDialog
  };

  const rowActions: DataTableRowActionsConfig<TreatmentRow> = useMemo(
    () => ({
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
    }),
    [handleEdit, t]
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
    tabFilter: options.tabFilter,
    handleTabFilterChange: options.onTabFilterChange,
    handleRowClick,
    handleRowHover,
    treatmentDialog: dialogState
  };
}
