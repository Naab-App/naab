import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/app-data';
import type {
  BranchSortBy,
  GetBranchesQueryParams
} from '@/lib/domain-types/branches';
import { keepPreviousData, useQueryClient } from '@/lib/react-query-compat';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { BranchesTable } from '@/components/pages/_app/branches/branches-table';
import { useResolvedPaginatedQueryData } from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useBranches } from '@/hooks/pages/_app/branches';
import { useBranchFilterFields } from '@/hooks/pages/_app/branches/filter-fields';

const BRANCHES_SORT_MAPPING: ColumnSortMapping<BranchSortBy> = {
  name: 'name',
  phone: 'phone',
  address: 'address',
  createdAt: 'createdAt',
  status: 'isActive'
};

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

export function BranchesPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/branches'
  });
  const tabFilter = tab ?? 'all';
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

  const branchesQuery = api.branches.hooks.useGetBranches(queryParams, {
    placeholderData: keepPreviousData
  });

  const resolvedBranchesData = useResolvedPaginatedQueryData(
    branchesQuery.data,
    branchesQuery.isFetching,
    true
  );

  const prefetchTabData = useCallback(
    async (value: string) => {
      await queryClient.ensureQueryData(
        api.branches.queryOptions.list(
          buildBranchesQueryParams(value, undefined, undefined)
        )
      );
    },
    [queryClient]
  );

  const branches = useBranches({
    branchesData: resolvedBranchesData,
    isLoading: branchesQuery.isLoading,
    isFetching: branchesQuery.isFetching
  });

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
  }, [editId, filters, navigate, tab]);

  return (
    <BranchesTable
      branches={branches}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
      serverSort={serverSort}
      highlightedRowId={highlightId}
      onHighlightHandled={handleHighlightHandled}
      onTabPrefetch={prefetchTabData}
    />
  );
}
