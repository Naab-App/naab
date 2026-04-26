import { useMemo, useState } from 'react';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type {
  FamilySortBy,
  GetFamiliesQueryParams
} from '@/lib/convex/data/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getFamilyFilterFields } from '@/constants/pages/_app/families/filter-fields';
import { useResolvedPaginatedQueryData } from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useUrlTabFilter } from '@/hooks/common/url-tab-filter';
import { useFamilies } from '@/hooks/pages/_app/families';
import {
  combineSerializedBackendFilters,
  serializeBackendRuleFilter
} from '@/utils/common/filter-serializer';

const COLUMN_SORT_MAPPING: ColumnSortMapping<FamilySortBy> = {
  name: 'name',
  headPatientName: 'headPatientName',
  memberCount: 'memberCount'
};

const FAMILIES_CONVEX_MAX_LIMIT = 100;

const DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

function familiesTabToParams(
  tab: FamilyTabFilter
): Partial<GetFamiliesQueryParams> {
  if (tab === 'single') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'memberCount',
        operator: 'eq',
        value: 1
      })
    };
  }
  if (tab === 'multiple') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'memberCount',
        operator: 'gt',
        value: 1
      })
    };
  }

  return {};
}

export type FamiliesPageResultHook = ReturnType<typeof useFamiliesPage>;

export function useFamiliesPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/families' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const filterFields = useMemo(() => getFamilyFilterFields(t), [t]);
  const [search, setSearch] = useState('');
  const tableSort = useTableSort(COLUMN_SORT_MAPPING);
  const urlTab = useUrlTabFilter<FamilyTabFilter>({
    to: '/families',
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter
  });
  const { onFiltersChange } = useUrlFilterSync({ to: '/families' });
  const tableFilters = useServerAdvancedFilters({
    fields: filterFields,
    feature: 'families',
    initialFilterParam: filters,
    onFiltersChange
  });

  const queryParams = useMemo(() => {
    const tabParams = familiesTabToParams(urlTab.tabFilter);
    const tabParamsRecord = tabParams as Record<string, unknown>;
    const tabFilterSerialized =
      typeof tabParamsRecord.filter === 'string'
        ? tabParamsRecord.filter
        : undefined;
    const { filter: _omitTabFilter, ...tabRest } = tabParamsRecord;

    const merged: Record<string, unknown> = {
      page: 1,
      limit: FAMILIES_CONVEX_MAX_LIMIT,
      sortOrder: 'asc',
      ...tabRest
    };
    if (search) {
      merged.search = search;
    }
    const combinedFilter = combineSerializedBackendFilters([
      tableFilters.serializedFilter,
      tabFilterSerialized
    ]);
    if (combinedFilter) {
      merged.filter = combinedFilter;
    }
    if (tableSort.sortParams.sortBy) {
      merged.sortBy = tableSort.sortParams.sortBy;
      merged.sortOrder = tableSort.sortParams.sortOrder;
    }

    return merged as GetFamiliesQueryParams;
  }, [
    search,
    tableFilters.serializedFilter,
    tableSort.sortParams,
    urlTab.tabFilter
  ]);

  const familiesListQuery = familiesHooks.useGetFamilies(queryParams);
  const familiesData = useResolvedPaginatedQueryData(
    familiesListQuery.data,
    familiesListQuery.isLoading,
    true
  );

  const families = useFamilies({
    familiesData: familiesData.data,
    isLoading: familiesListQuery.isLoading,
    isFetching: familiesListQuery.isFetching,
    tabFilter: urlTab.tabFilter,
    onTabFilterChange: urlTab.onTabFilterChange
  });

  return {
    families,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch,
    tableSort
  };
}
