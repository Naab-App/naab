import { useMemo } from 'react';
import { familyListPageQuery } from '@/lib/convex/data/families';
import type {
  FamilySortBy,
  GetFamiliesQueryParams
} from '@/lib/convex/data/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getFamilyFilterFields } from '@/constants/pages/_app/families/filter-fields';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useFamilies } from '@/hooks/pages/_app/families';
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

export type FamiliesPageResultHook = ReturnType<typeof useFamiliesPage>;

export function useFamiliesPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/families' });
  const filterFields = useMemo(() => getFamilyFilterFields(t), [t]);

  const tablePage = useTablePageQuery({
    route: { to: '/families' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    filterFields,
    feature: 'families',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: familyListPageQuery,
    tabToParams: familiesTabToParams,
    extraParams: {
      page: 1,
      limit: FAMILIES_CONVEX_MAX_LIMIT,
      sortOrder: 'asc'
    },
    sourceQueryParams: {
      page: 1,
      limit: 1,
      sortOrder: 'asc'
    }
  });

  const families = useFamilies({
    familiesData: tablePage.data.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange
  });

  return {
    families,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination
  };
}
