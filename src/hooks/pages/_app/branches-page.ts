import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BranchSortBy, GetBranchesQueryParams } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { useResolvedPaginatedQueryData } from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import {
  useBranches,
  type BranchTabFilter
} from '@/hooks/pages/_app/branches';
import { useBranchFilterFields } from '@/hooks/pages/_app/branches/filter-fields';

const BRANCHES_SORT_MAPPING: ColumnSortMapping<BranchSortBy> = {
  name: 'name',
  phone: 'phone',
  address: 'address',
  createdAt: 'createdAt',
  status: 'isActive'
};

const DEFAULT_TAB_FILTER: BranchTabFilter = 'all';
const TAB_FILTERS: BranchTabFilter[] = ['all', 'active', 'inactive'];

function toBranchTabFilter(value: string | undefined): BranchTabFilter {
  if (value && TAB_FILTERS.includes(value as BranchTabFilter)) {
    return value as BranchTabFilter;
  }

  return DEFAULT_TAB_FILTER;
}

function buildBranchesQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetBranchesQueryParams {
  const params: GetBranchesQueryParams = {};
  if (tab === 'active') params.isActive = true;
  if (tab === 'inactive') params.isActive = false;
  if (search) params.search = search;
  if (filter) params.filter = filter;

  return params;
}

export type UseBranchesPageReturn = ReturnType<typeof useBranchesPage>;

export function useBranchesPage() {
  const navigate = useNavigate();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/branches'
  });
  const tabFilter = toBranchTabFilter(tab);
  const [search, setSearch] = useState<string>('');
  const branchFilterFields = useBranchFilterFields();
  const serverSort = useServerSort(BRANCHES_SORT_MAPPING);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/branches',
        to: '/branches',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: branchFilterFields,
    feature: 'branches',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const queryParams = useMemo(() => {
    const params = buildBranchesQueryParams(
      tabFilter,
      search || undefined,
      serverFilters.serializedFilter
    );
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

  const branchesData = useQuery(
    convexApi.branches.listPage,
    queryParams ?? {}
  );
  const isBranchesLoading = branchesData === undefined;

  const resolvedBranchesData = useResolvedPaginatedQueryData(
    branchesData,
    isBranchesLoading,
    true
  );

  const handleTabFilterChange = useCallback(
    (value: BranchTabFilter) => {
      if (value === tabFilter) {
        return;
      }

      navigate({
        to: '/branches',
        search: (previousSearch) => ({
          ...previousSearch,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
      });
    },
    [navigate, tabFilter]
  );

  const branches = useBranches({
    branchesData: resolvedBranchesData,
    isLoading: isBranchesLoading,
    isFetching: isBranchesLoading,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  const prefetchTabData = useCallback(async (value: string) => {
    void value;
  }, []);

  const editIdConsumedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editId || editIdConsumedRef.current === editId) return;
    const branchRows = resolvedBranchesData.data;
    if (!branchRows?.length) return;
    editIdConsumedRef.current = editId;
    const branch = branchRows.find((b) => b.id === editId);
    if (branch) {
      branches.addBranchDialog.openDialog(branch);
    }
    navigate({
      to: '/branches',
      search: { tab, filters, editId: undefined },
      replace: true
    });
  }, [
    editId,
    resolvedBranchesData.data,
    branches.addBranchDialog,
    navigate,
    tab,
    filters
  ]);

  const handleHighlightHandled = useCallback(() => {
    navigate({
      to: '/branches',
      search: {
        tab,
        filters,
        editId: undefined,
        highlightId: undefined
      },
      replace: true
    });
  }, [filters, navigate, tab]);

  return {
    branches,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    serverSort,
    highlightedRowId: highlightId,
    onHighlightHandled: handleHighlightHandled,
    onTabPrefetch: prefetchTabData
  };
}
