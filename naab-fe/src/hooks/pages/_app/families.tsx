import { useCallback, useMemo } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { FamilyListItem } from '@/lib/convex/data/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import {
  PencilSimpleIcon,
  PlusIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useFamilyDialog } from '@/hooks/pages/_app/families/family-dialog';
import { useFamilyDetailPreload } from '@/hooks/pages/_app/families/family-detail-preload';

export type FamilyTableRow = FamilyListItem;

interface FamiliesPropsHook {
  familiesData: FamilyListItem[];
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: FamilyTabFilter;
  onTabFilterChange: (value: FamilyTabFilter) => void;
  columns: ColumnDef<FamilyTableRow>[];
}

export function buildFamiliesColumns(
  t: TFunction
): ColumnDef<FamilyTableRow>[] {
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
            {name || '—'}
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

const FAMILY_ACTIONS_COLUMN: ColumnDef<FamilyTableRow> = {
  id: 'actions',
  header: '',
  meta: { actionsWidth: 48, align: 'end', filterable: false }
};

export type FamiliesHook = ReturnType<typeof useFamilies>;

export function useFamilies(props: FamiliesPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const permissions = usePermissions();
  const familyDetailPreload = useFamilyDetailPreload();

  const canReadFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_READ);
  const canCreateFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_CREATE);
  const canUpdateFamilies =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_UPDATE);

  const familyDialog = useFamilyDialog({
    isPermissionsReady: permissions.isPermissionsReady,
    canCreateFamilies,
    canUpdateFamilies
  });

  const data = props.familiesData;

  const columns: ColumnDef<FamilyTableRow>[] = canUpdateFamilies
    ? [...props.columns, FAMILY_ACTIONS_COLUMN]
    : props.columns;

  const tabs: DataTableTabsConfig<FamilyTableRow> = {
    field: 'memberCount',
    tabs: [
      { label: t('families.tabs.outstanding'), value: 'outstanding' },
      { label: t('families.tabs.upcoming'), value: 'upcoming' },
      { label: t('families.tabs.noMembers'), value: 'noMembers' }
    ]
  };

  const action: DataTableAction = {
    label: t('families.action.addFamily'),
    icon: PlusIcon,
    onClick: familyDialog.openCreateDialog
  };

  const rowActions: DataTableRowActionsConfig<FamilyTableRow> | undefined =
    useMemo(() => {
      if (!canUpdateFamilies) {
        return undefined;
      }

      return {
        mode: 'menu',
        enableRowContextMenu: true,
        menuWidthClassName: 'w-44',
        actionsColumnWidth: 48,
        getActions: (family) => [
          {
            key: 'edit',
            label: t('common.edit'),
            icon: PencilSimpleIcon,
            permission: { permission: PERMISSIONS.FAMILIES_UPDATE },
            onClick: () => familyDialog.openEditDialog(family)
          }
        ]
      };
    }, [canUpdateFamilies, familyDialog.openEditDialog, t]);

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
    (family: FamilyTableRow) => {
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
    (family: FamilyTableRow) => {
      if (!canReadFamilies) {
        return;
      }

      familyDetailPreload(family.id);
    },
    [canReadFamilies, familyDetailPreload]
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
    canReadFamilies,
    familyDialog
  };
}
