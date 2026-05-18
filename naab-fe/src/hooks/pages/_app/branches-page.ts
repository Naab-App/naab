import { useMemo } from 'react';
import {
  type BranchSortBy,
  type GetBranchesQueryParams,
  hooks as branchHooks,
  branchListPageQuery
} from '@/lib/convex/data/branches';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getBranchFilterFields } from '@/constants/pages/_app/branches/filter-fields';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import { type BranchTabFilter, useBranches } from '@/hooks/pages/_app/branches';

const BRANCHES_SORT_MAPPING: ColumnSortMapping<BranchSortBy> = {
  name: 'name',
  phone: 'phone',
  address: 'address',
  createdAt: { field: 'createdAt', type: 'date' },
  status: { field: 'isActive', type: 'boolean' }
};

const DEFAULT_TAB_FILTER: BranchTabFilter = 'all';
const TAB_FILTERS: BranchTabFilter[] = ['all', 'active', 'inactive'];

function toBranchTabFilter(value: string | undefined): BranchTabFilter {
  if (value && TAB_FILTERS.includes(value as BranchTabFilter)) {
    return value as BranchTabFilter;
  }

  return DEFAULT_TAB_FILTER;
}

function branchesTabToParams(
  tab: BranchTabFilter
): Partial<GetBranchesQueryParams> {
  if (tab === 'active') return { includeInactive: true, isActive: true };
  if (tab === 'inactive') return { includeInactive: true, isActive: false };

  return { includeInactive: true };
}

export type BranchesPageResultHook = ReturnType<typeof useBranchesPage>;

export function useBranchesPage() {
  const { t } = useTranslation();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/branches'
  });
  const tabFilter = toBranchTabFilter(tab);
  const filterFields = useMemo(() => getBranchFilterFields(t), [t]);
  const branchCatalogQuery = branchHooks.useGetBranches({
    includeInactive: true,
    limit: 1
  });

  const tablePage = useTablePageQuery({
    route: { to: '/branches' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter,
    currentFilters: filters,
    filterFields,
    feature: 'branches',
    columnSortMapping: BRANCHES_SORT_MAPPING,
    query: branchListPageQuery,
    tabToParams: branchesTabToParams,
    sourceQueryParams: { includeInactive: true, limit: 1 }
  });

  const branches = useBranches({
    branchesData: tablePage.data,
    isBranchCatalogEmpty:
      branchCatalogQuery.data !== undefined &&
      branchCatalogQuery.data.meta.total === 0,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange
  });

  useUrlEditIdConsumer({
    to: '/branches',
    editId,
    items: tablePage.data.data,
    getId: (b) => b.id,
    onConsume: (b) => {
      branches.addBranchDialog.openDialog(b);
    }
  });

  const highlight = useUrlHighlight({ to: '/branches', highlightId });

  return {
    branches,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty:
      tablePage.isSourceEmpty ??
      (branchCatalogQuery.data !== undefined &&
        branchCatalogQuery.data.meta.total === 0),
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination,
    highlightedRowId: highlight.highlightedRowId,
    onHighlightHandled: highlight.onHighlightHandled
  };
}
