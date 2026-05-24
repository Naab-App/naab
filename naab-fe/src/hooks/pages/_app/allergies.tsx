import { useMemo } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  AllergyListItem,
  DangerLevel
} from '@/lib/convex/data/allergies/types';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { ALLERGY_DANGER_LEVELS } from '@naab/shared/clinical';
import { getAllergyDangerBadgeVariant } from '@/utils/common/allergy-badge';
import {
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useAllergyDialog } from '@/hooks/pages/_app/allergies/allergy-dialog';
import { useDeleteAllergyDialog } from '@/hooks/pages/_app/allergies/delete-allergy-dialog';

export type AllergyRow = AllergyListItem;

interface AllergiesPropsHook {
  allergiesData: AllergyListItem[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: AllergyTabFilter;
  onTabFilterChange: (value: AllergyTabFilter) => void;
  columns: ColumnDef<AllergyRow>[];
}

export function buildAllergiesColumns(t: TFunction): ColumnDef<AllergyRow>[] {
  return [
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
      meta: {
        align: 'center',
        filterType: 'enum',
        filterOptions: ALLERGY_DANGER_LEVELS.map((value) => ({
          label: t(`allergies.dangerLevel.${value}`),
          value
        }))
      },
      cell: (info) => {
        const level = info.getValue<DangerLevel>();

        return (
          <Badge variant={getAllergyDangerBadgeVariant(level)}>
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
}

export type AllergiesHook = ReturnType<typeof useAllergies>;

export function useAllergies(props: AllergiesPropsHook) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const canCreateAllergies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.ALLERGIES_CREATE);
  const canUpdateAllergies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.ALLERGIES_UPDATE);
  const canDeleteAllergies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.ALLERGIES_DELETE);
  const canUseAllergyRowActions = canUpdateAllergies || canDeleteAllergies;

  const data = props.allergiesData;

  const allergyDialog = useAllergyDialog({
    isPermissionsReady: permissions.isPermissionsReady,
    canCreateAllergies,
    canUpdateAllergies,
    allergies: data
  });

  const deleteDialog = useDeleteAllergyDialog({
    isPermissionsReady: permissions.isPermissionsReady,
    canDeleteAllergies
  });

  const actionsColumn: ColumnDef<AllergyRow> = {
    id: 'actions',
    header: '',
    meta: { align: 'end', filterable: false }
  };

  const columns: ColumnDef<AllergyRow>[] = canUseAllergyRowActions
    ? [...props.columns, actionsColumn]
    : props.columns;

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
    onClick: allergyDialog.openCreateDialog
  };

  const rowActions: DataTableRowActionsConfig<AllergyRow> | undefined =
    useMemo(() => {
      if (!canUseAllergyRowActions) {
        return undefined;
      }

      return {
        mode: 'menu',
        enableRowContextMenu: true,
        menuWidthClassName: 'w-44',
        getActions: (allergy) => [
          {
            key: 'edit',
            label: t('common.edit'),
            icon: PencilSimpleIcon,
            permission: { permission: PERMISSIONS.ALLERGIES_UPDATE },
            onClick: () => allergyDialog.openEditDialog(allergy)
          },
          {
            key: 'delete',
            label: t('common.delete'),
            icon: TrashIcon,
            destructive: true,
            permission: { permission: PERMISSIONS.ALLERGIES_DELETE },
            onClick: () => deleteDialog.open(allergy)
          }
        ]
      };
    }, [allergyDialog.openEditDialog, canUseAllergyRowActions, deleteDialog.open, t]);

  const labels = {
    allTabLabel: t('allergies.tabs.all'),
    entriesKey: 'allergies.labels.entries',
    documentsKey: 'allergies.labels.documents',
    entriesIcon: WarningDiamondIcon,
    emptyTitle: t('allergies.labels.emptyMessage'),
    emptyDescription: t('allergies.labels.emptyDescription'),
    emptyIcon: WarningDiamondIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.allergies')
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
    canUpdateAllergies,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange,
    handleRowClick: allergyDialog.openEditDialog,
    allergyDialog,
    deleteDialog
  };
}
