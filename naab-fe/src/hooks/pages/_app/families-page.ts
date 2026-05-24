import { useCallback, useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import { familyListPageQuery } from '@/lib/convex/data/families';
import type {
  FamilyListItem,
  FamilySortBy,
  GetFamiliesQueryParams
} from '@/lib/convex/data/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import {
  buildFamiliesColumns,
  type FamilyTableRow,
  useFamilies
} from '@/hooks/pages/_app/families';
import { serializeBackendRuleFilter } from '@/utils/common/filter-serializer';

const COLUMN_SORT_MAPPING: ColumnSortMapping<FamilySortBy> = {
  name: 'name',
  headPatientName: 'headPatientName',
  memberCount: { field: 'memberCount', type: 'number' }
};

const FAMILIES_CONVEX_MAX_LIMIT = 100;

const DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

const FAMILY_TAB_FILTER_RULES: Record<
  Exclude<FamilyTabFilter, 'all'>,
  { field: string; operator: string; value: number }
> = {
  outstanding: { field: 'familyTotalUnpaid', operator: 'gt', value: 0 },
  upcoming: { field: 'upcomingVisitCount', operator: 'gt', value: 0 },
  noMembers: { field: 'memberCount', operator: 'eq', value: 0 }
};

function familiesTabToParams(
  tab: FamilyTabFilter
): Partial<GetFamiliesQueryParams> {
  if (tab === 'all') {
    return {};
  }

  return {
    filter: serializeBackendRuleFilter(FAMILY_TAB_FILTER_RULES[tab])
  };
}

export type FamiliesPageHook = ReturnType<typeof useFamiliesPage>;

export function useFamiliesPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/families' });
  const columns = useMemo(() => buildFamiliesColumns(t), [t]);

  const filterColumns = columns as ColumnDef<FamilyListItem, unknown>[];

  const tablePage = useTablePageQuery({
    route: { to: '/families' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    columns: filterColumns,
    feature: 'families',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: familyListPageQuery,
    tabToParams: familiesTabToParams,
    extraParams: {
      page: 1,
      limit: FAMILIES_CONVEX_MAX_LIMIT,
      sortOrder: 'asc'
    },
    sourceScopeParams: {
      sortOrder: 'asc'
    }
  });

  const families = useFamilies({
    familiesData: tablePage.data.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    columns
  });

  const isFamilyRowClickable = useCallback(
    (_row: FamilyTableRow) => families.canReadFamilies,
    [families.canReadFamilies]
  );

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<FamilyTableRow, unknown, FamilyTabFilter> => ({
      tableId: 'families',
      columns: families.columns,
      data: families.data,
      isLoading: families.isLoading,
      isFetching: families.isFetching,
      tabs: families.tabs,
      action: families.action,
      actionPermission: { permission: PERMISSIONS.FAMILIES_CREATE },
      rowActions: families.rowActions,
      labels: families.labels,
      isSourceEmpty: tablePage.isSourceEmpty,
      isError: tablePage.isError,
      onRetry: tablePage.refetch,
      advancedFilters: tablePage.advancedFilters,
      onSearchChange: tablePage.onSearchChange,
      tabFilter: families.tabFilter,
      onTabFilterChange: families.handleTabFilterChange,
      onRowClick: families.handleRowClick,
      onRowHover: families.handleRowHover,
      isRowClickable: isFamilyRowClickable,
      columnSortMapping: tablePage.tableSort.columnSortMapping,
      onSortingChange: tablePage.tableSort.onSortingChange,
      serverPagination: tablePage.serverPagination,
      manualTabFilter: true
    }),
    [
      families.action,
      families.columns,
      families.data,
      families.handleRowClick,
      families.handleRowHover,
      families.handleTabFilterChange,
      families.isFetching,
      families.isLoading,
      families.labels,
      families.rowActions,
      families.tabFilter,
      families.tabs,
      isFamilyRowClickable,
      tablePage.advancedFilters,
      tablePage.isError,
      tablePage.isSourceEmpty,
      tablePage.onSearchChange,
      tablePage.refetch,
      tablePage.serverPagination,
      tablePage.tableSort.columnSortMapping,
      tablePage.tableSort.onSortingChange
    ]
  );

  return {
    families,
    dataTablePageProps
  };
}
