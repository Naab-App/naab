import { useMemo } from 'react';
import {
  type BranchListItem,
  type BranchSortBy,
  branchListPageQuery
} from '@/lib/convex/data/branches';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import { buildBranchesColumns, useBranches } from '@/hooks/pages/_app/branches';

const COLUMN_SORT_MAPPING: ColumnSortMapping<BranchSortBy> = {
  name: 'name',
  phone: 'phone',
  address: 'address',
  createdAt: { field: 'createdAt', type: 'date' }
};

export function useBranchesPage() {
  const { t, i18n } = useTranslation();
  const { filters, editId, highlightId } = useSearch({
    from: '/_app/branches'
  });
  const columns = useMemo(
    () => buildBranchesColumns(t, i18n.language),
    [i18n.language, t]
  );

  const tablePage = useTablePageQuery({
    route: { to: '/branches' },
    defaultTab: 'all',
    currentTab: 'all',
    currentFilters: filters,
    columns: columns as ColumnDef<BranchListItem, unknown>[],
    feature: 'branches',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: branchListPageQuery,
    tabToParams: () => ({}),
    sourceScopeParams: {},
    serverPagination: true
  });

  const branches = useBranches({
    branchesData: tablePage.data,
    isBranchCatalogEmpty: tablePage.isSourceEmpty === true,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    columns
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

  const onHighlightHandled = useUrlHighlight('/branches');

  return {
    branches,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    isError: tablePage.isError,
    onRetry: tablePage.refetch,
    highlightedRowId: highlightId,
    onHighlightHandled,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination
  };
}
