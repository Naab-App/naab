import { useMemo } from 'react';
import { familyListPageQuery } from '@/lib/convex/data/families';
import type {
  FamilyListItem,
  FamilySortBy,
  GetFamiliesQueryParams
} from '@/lib/convex/data/families/types';
import type { ColumnDef } from '@tanstack/react-table';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { buildFamiliesColumns, useFamilies } from '@/hooks/pages/_app/families';
import { serializeBackendRuleFilter } from '@/utils/common/filter-serializer';

const COLUMN_SORT_MAPPING: ColumnSortMapping<FamilySortBy> = {
  name: 'name',
  headPatientName: 'headPatientName',
  memberCount: { field: 'memberCount', type: 'number' }
};

const FAMILIES_CONVEX_MAX_LIMIT = 100;

const DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

function familiesTabToParams(
  tab: FamilyTabFilter
): Partial<GetFamiliesQueryParams> {
  if (tab === 'outstanding') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'familyTotalUnpaid',
        operator: 'gt',
        value: 0
      })
    };
  }
  if (tab === 'upcoming') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'upcomingVisitCount',
        operator: 'gt',
        value: 0
      })
    };
  }
  if (tab === 'noMembers') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'memberCount',
        operator: 'eq',
        value: 0
      })
    };
  }

  return {};
}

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

  return {
    families,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    isError: tablePage.isError,
    onRetry: tablePage.refetch,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination
  };
}
