import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import type { GetFamiliesQueryParams } from '@/api/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { keepPreviousData } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { FamiliesTable } from '@/components/pages/_app/families/families-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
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

const DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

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

function buildFamiliesQueryParams(
  tabValue: FamilyTabFilter | undefined,
  search: string | undefined,
  filter: string | undefined
): GetFamiliesQueryParams | undefined {
  const params: GetFamiliesQueryParams = {};
  const combinedFilter = combineSerializedBackendFilters([
    filter,
    getFamiliesTabFilter(tabValue)
  ]);

  if (search) {
    params.search = search;
  }
  if (combinedFilter) {
    params.filter = combinedFilter;
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

export function FamiliesPage() {
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/families' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const { hasPermission } = usePermissions();
  const canReadFamilies = hasPermission(PERMISSIONS.FAMILIES_READ);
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

  const queryParams = useMemo(() => {
    const baseParams = buildFamiliesQueryParams(
      tabFilter,
      search || undefined,
      serverFilters.serializedFilter
    );
    const params: GetFamiliesQueryParams = { ...baseParams };
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  }, [
    tabFilter,
    search,
    serverFilters.serializedFilter,
    serverSort.sortParams
  ]);

  const familiesQuery = api.families.hooks.useGetFamilies(queryParams, {
    enabled: canReadFamilies,
    placeholderData: keepPreviousData
  });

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
    familiesData: familiesQuery.data?.data ?? [],
    isLoading: familiesQuery.isLoading,
    isFetching: familiesQuery.isFetching,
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
