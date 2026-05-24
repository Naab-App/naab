import { useMemo } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { TreatmentListResponse } from '@/lib/convex/data/treatments';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import {
  CheckCircleIcon,
  MinusCircleIcon,
  PencilSimpleIcon,
  PillIcon,
  PlusIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { getTreatmentCreateFormDefaults } from '@/utils/pages/_app/treatments/treatment-create-defaults';

type TreatmentStatus = 'active' | 'inactive';

export interface TreatmentRow {
  id: string;
  name: string;
  price: string;
  color: string;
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

export type TreatmentsHook = ReturnType<typeof useTreatments>;

export function useTreatments(props: TreatmentsPropsHook) {
  const { t } = useTranslation();
  const permissions = usePermissions();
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
      isActive: treatment.isActive,
      status: treatment.isActive ? 'active' : 'inactive'
    })) ?? [];

  const existingTreatments = useMemo(
    () =>
      data.map((treatment) => ({
        id: treatment.id,
        name: treatment.name
      })),
    [data]
  );

  const dialogState = useTreatmentDialog({
    existingTreatments,
    guardReadPermission: true
  });

  const { openCreateDialog, openEditDialog } = dialogState;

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
