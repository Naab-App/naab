import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  TreatmentListResponse,
  TreatmentScope
} from '@/lib/convex/data/treatments';
import { hooks as treatmentsHooks } from '@/lib/convex/data/treatments';
import { handleError } from '@/lib/errors';
import {
  type TreatmentFormInputSchema,
  type TreatmentFormSchema,
  createTreatmentFormSchema
} from '@/schemas/pages/_app/treatments/treatment-dialog';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  DEFAULT_TREATMENT_SCOPE,
  TREATMENT_SCOPES
} from '@naab/shared/clinical';
import {
  CheckCircleIcon,
  MinusCircleIcon,
  PencilSimpleIcon,
  PillIcon,
  PlusIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useAppForm } from '@/hooks/common/app-form';
import { usePermissions } from '@/hooks/common/permissions';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { getTreatmentCreateFormDefaults } from '@/utils/pages/_app/treatments/treatment-create-defaults';

type TreatmentStatus = 'active' | 'inactive';

export interface TreatmentRow {
  id: string;
  name: string;
  price: string;
  color: string;
  scope: TreatmentScope;
  isActive: boolean;
  status: TreatmentStatus;
}

interface TreatmentsPropsHook {
  treatmentsData: TreatmentListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: TreatmentTabFilter;
  onTabFilterChange: (value: TreatmentTabFilter) => void;
  columns: ColumnDef<TreatmentRow>[];
}

export function buildTreatmentsColumns(
  t: TFunction
): ColumnDef<TreatmentRow>[] {
  return [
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
      meta: { filterType: 'number' },
      cell: (info) => (
        <span className="text-text-primary">
          {formatCurrency(parseNumeric(info.getValue<string>()))}
        </span>
      )
    },
    {
      accessorKey: 'color',
      header: t('treatments.columns.color'),
      meta: { filterable: false },
      cell: (info) => {
        const color = info.getValue<string>();

        return (
          <span
            className="block size-5 rounded-[0.6rem] border border-black/10"
            style={{ backgroundColor: color }}
          />
        );
      }
    },
    {
      accessorKey: 'scope',
      header: t('treatments.columns.scope'),
      meta: {
        filterType: 'enum',
        filterOptions: TREATMENT_SCOPES.map((scope) => ({
          label: t(`treatments.scope.${scope}`),
          value: scope
        }))
      },
      cell: (info) => {
        const scope = info.getValue<TreatmentScope>();

        return (
          <Badge variant="secondary" className="uppercase tracking-wide">
            {t(`treatments.scope.${scope}`)}
          </Badge>
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('treatments.columns.status'),
      meta: {
        filterFieldId: 'isActive',
        filterType: 'boolean',
        filterOptions: [
          { label: t('treatments.status.active'), value: 'true' },
          { label: t('treatments.status.inactive'), value: 'false' }
        ]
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
}

interface TreatmentDialogState {
  isOpen: boolean;
  isEditMode: boolean;
  isSubmitting: boolean;
  canCreateTreatments: boolean;
  canUpdateTreatments: boolean;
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
    price: parseNumeric(treatment.price),
    color: treatment.color,
    scope: treatment.scope,
    isActive: treatment.isActive,
    sortOrder: 0
  };
}

export function useTreatments(props: TreatmentsPropsHook) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const canReadTreatments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.TREATMENTS_READ);
  const canCreateTreatments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.TREATMENTS_CREATE);
  const canUpdateTreatments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.TREATMENTS_UPDATE);

  const data: TreatmentRow[] =
    props.treatmentsData.data?.map((treatment) => ({
      id: treatment.id,
      name: treatment.name,
      price: treatment.price,
      color: treatment.color,
      scope: treatment.scope ?? DEFAULT_TREATMENT_SCOPE,
      isActive: treatment.isActive,
      status: treatment.isActive ? 'active' : 'inactive'
    })) ?? [];

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTreatment, setSelectedTreatment] =
    useState<TreatmentRow | null>(null);
  const treatmentDuplicateContextRef = useRef<{
    existing: { id: string; name: string }[];
    editingId: string | null;
  }>({ existing: [], editingId: null });

  treatmentDuplicateContextRef.current = {
    existing: data.map((treatment) => ({
      id: treatment.id,
      name: treatment.name
    })),
    editingId: selectedTreatment?.id ?? null
  };

  const formSchema = useMemo(
    () =>
      createTreatmentFormSchema(t, () => treatmentDuplicateContextRef.current),
    [t]
  );

  const form = useAppForm<
    TreatmentFormInputSchema,
    unknown,
    TreatmentFormSchema
  >({
    defaultValues: getTreatmentCreateFormDefaults(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createTreatmentMutation = treatmentsHooks.useCreateTreatment();
  const updateTreatmentMutation = treatmentsHooks.useUpdateTreatment();
  const isSubmitting = false;

  const openCreateDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canCreateTreatments) {
      toast.error(t('treatments.toasts.createPermissionDenied'));

      return;
    }

    setSelectedTreatment(null);
    form.reset(getTreatmentCreateFormDefaults());
    setIsDialogOpen(true);
  }, [canCreateTreatments, form, permissions.isPermissionsReady, t]);

  const openEditDialog = useCallback(
    (treatment: TreatmentRow) => {
      if (permissions.isPermissionsReady && !canUpdateTreatments) {
        toast.error(t('treatments.toasts.updatePermissionDenied'));

        return;
      }

      setSelectedTreatment(treatment);
      form.reset(getFormValuesFromTreatment(treatment));
      setIsDialogOpen(true);
    },
    [canUpdateTreatments, form, permissions.isPermissionsReady, t]
  );

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
  }, []);

  useEffect(() => {
    if (
      !isDialogOpen ||
      !permissions.isPermissionsReady ||
      !canReadTreatments
    ) {
      return;
    }

    if (selectedTreatment === null && !canCreateTreatments) {
      closeDialog();
      toast.error(t('treatments.toasts.createPermissionRevoked'));

      return;
    }

    if (selectedTreatment !== null && !canUpdateTreatments) {
      closeDialog();
      toast.error(t('treatments.toasts.updatePermissionRevoked'));
    }
  }, [
    canCreateTreatments,
    canReadTreatments,
    canUpdateTreatments,
    closeDialog,
    isDialogOpen,
    permissions.isPermissionsReady,
    selectedTreatment,
    t
  ]);

  const onSubmit = form.handleSubmit((values) => {
    const payload = {
      name: values.name.trim(),
      price: values.price ?? 0,
      color: values.color.toUpperCase(),
      scope: values.scope,
      isActive: selectedTreatment ? values.isActive : true
    };

    closeDialog();

    if (selectedTreatment) {
      updateTreatmentMutation.mutate(
        {
          treatmentId: selectedTreatment.id,
          body: payload
        },
        {
          onSuccess: () => {
            toast.success(t('treatments.toasts.updateSuccess'));
          },
          onError: (error) => handleError(error, { forceToast: true })
        }
      );

      return;
    }

    createTreatmentMutation.mutate(payload, {
      onSuccess: () => {
        toast.success(t('treatments.toasts.createSuccess'));
      },
      onError: (error) => handleError(error, { forceToast: true })
    });
  });

  const actionsColumn: ColumnDef<TreatmentRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end', filterable: false }
  };

  const columns: ColumnDef<TreatmentRow>[] = canUpdateTreatments
    ? [...props.columns, actionsColumn]
    : props.columns;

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
                  permission: { permission: PERMISSIONS.TREATMENTS_UPDATE },
                  onClick: () => openEditDialog(treatment)
                }
              ]
            }
          : undefined,
      [canUpdateTreatments, openEditDialog, t]
    );

  const labels = {
    allTabLabel: t('treatments.tabs.all'),
    entriesKey: 'treatments.labels.entries',
    documentsKey: 'treatments.labels.documents',
    entriesIcon: PillIcon,
    emptyTitle: t('treatments.labels.emptyTitle'),
    emptyDescription: t('treatments.labels.emptyDescription'),
    emptyIcon: PillIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.treatments')
  };

  const dialogState: TreatmentDialogState = {
    isOpen: isDialogOpen,
    isEditMode: selectedTreatment !== null,
    isSubmitting,
    canCreateTreatments,
    canUpdateTreatments,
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
    rowActions,
    labels,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    canCreateTreatments,
    canUpdateTreatments,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange,
    handleRowClick: openEditDialog,
    treatmentDialog: dialogState
  };
}
