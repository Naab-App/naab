import { useCallback, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { useQuery as useConvexQuery } from 'convex/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { FamiliesTable } from '@/components/pages/_app/families/families-table';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useFamilies } from '@/hooks/pages/_app/families';
import { useFamilyFilterFields } from '@/hooks/pages/_app/families/filter-fields';
import {
  combineSerializedBackendFilters,
  serializeBackendRuleFilter
} from '@/utils/common/filter-serializer';

const COLUMN_SORT_MAPPING: ColumnSortMapping = {
  name: 'name',
  headPatientName: 'headPatientName',
  memberCount: 'memberCount'
};

const FAMILIES_CONVEX_MAX_LIMIT = 100;

const DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

function toFamilyListSortBy(
  value: string | undefined
): 'name' | 'headPatientName' | 'memberCount' | undefined {
  if (
    value === 'name' ||
    value === 'headPatientName' ||
    value === 'memberCount'
  ) {
    return value;
  }

  return undefined;
}

function getFamiliesTabFilter(
  tabValue: FamilyTabFilter | undefined
): string | undefined {
  if (tabValue === 'single') {
    return serializeBackendRuleFilter({
      field: 'memberCount',
      operator: 'eq',
      value: 1
    });
  }

  if (tabValue === 'multiple') {
    return serializeBackendRuleFilter({
      field: 'memberCount',
      operator: 'gt',
      value: 1
    });
  }

  return undefined;
}

function buildFamiliesListConvexArgs(
  tabValue: FamilyTabFilter | undefined,
  search: string | undefined,
  filter: string | undefined,
  sortBy: string | undefined,
  sortOrder: 'asc' | 'desc' | undefined
) {
  const combinedFilter = combineSerializedBackendFilters([
    filter,
    getFamiliesTabFilter(tabValue)
  ]);

  return {
    page: 1,
    limit: FAMILIES_CONVEX_MAX_LIMIT,
    search: search || undefined,
    filter: combinedFilter,
    sortBy: toFamilyListSortBy(sortBy),
    sortOrder: sortOrder ?? 'asc'
  };
}

export function FamiliesPage() {
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/families' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const familyFilterFields = useFamilyFilterFields();
  const serverSort = useServerSort(COLUMN_SORT_MAPPING);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/families',
        to: '/families',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: familyFilterFields,
    feature: 'families',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const convexListArgs = useMemo(
    () =>
      buildFamiliesListConvexArgs(
        tabFilter,
        search || undefined,
        serverFilters.serializedFilter,
        serverSort.sortParams.sortBy,
        serverSort.sortParams.sortOrder
      ),
    [
      tabFilter,
      search,
      serverFilters.serializedFilter,
      serverSort.sortParams.sortBy,
      serverSort.sortParams.sortOrder
    ]
  );

  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const familiesLive = useConvexQuery(
    convexApi.families.list,
    convexAuthedQuerySkip ? 'skip' : convexListArgs
  );

  const handleTabFilterChange = useCallback(
    (value: FamilyTabFilter) => {
      navigate({
        to: '/families',
        search: (prev) => ({
          ...prev,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
      });
    },
    [navigate]
  );

  const families = useFamilies({
    familiesData: familiesLive?.data ?? [],
    isLoading: !convexAuthedQuerySkip && familiesLive === undefined,
    isFetching: false,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  return (
    <FamiliesTable
      families={families}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
      serverSort={serverSort}
    />
  );
}
