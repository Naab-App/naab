import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { BranchSortBy, GetBranchesQueryParams } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useSearch } from '@tanstack/react-router';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import {
  useBranches,
  type BranchTabFilter
} from '@/hooks/pages/_app/branches';
import { getBranchFilterFields } from '@/constants/pages/_app/branches/filter-fields';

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

function branchesTabToParams(
  tab: BranchTabFilter
): Partial<GetBranchesQueryParams> {
  if (tab === 'active') return { isActive: true };
  if (tab === 'inactive') return { isActive: false };

  return {};
}

export type BranchesPageResultHook = ReturnType<typeof useBranchesPage>;

export function useBranchesPage() {
  const { t } = useTranslation();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/branches'
  });
  const tabFilter = toBranchTabFilter(tab);
  const filterFields = useMemo(() => getBranchFilterFields(t), [t]);

  const tablePage = useTablePageQuery({
    route: { to: '/branches' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter,
    currentFilters: filters,
    filterFields,
    feature: 'branches',
    columnSortMapping: BRANCHES_SORT_MAPPING,
    query: convexApi.branches.listPage,
    tabToParams: branchesTabToParams
  });

  const branches = useBranches({
    branchesData: tablePage.data,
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
    tableSort: tablePage.tableSort,
    highlightedRowId: highlight.highlightedRowId,
    onHighlightHandled: highlight.onHighlightHandled
  };
}
