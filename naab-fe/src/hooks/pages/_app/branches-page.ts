import { useCallback, useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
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
import {
  buildBranchesColumns,
  type BranchesHook,
  useBranches
} from '@/hooks/pages/_app/branches';

const COLUMN_SORT_MAPPING: ColumnSortMapping<BranchSortBy> = {
  name: 'name',
  phone: 'phone',
  address: 'address',
  createdAt: { field: 'createdAt', type: 'date' }
};

type BranchTableRow = BranchesHook['data'][number];

export type BranchesPageHook = ReturnType<typeof useBranchesPage>;

export function useBranchesPage() {
  const { t, i18n } = useTranslation();
  const { filters, editId, highlightId } = useSearch({
    from: '/_app/branches'
  });
  const columns = useMemo(
    () => buildBranchesColumns(t, i18n.language),
    [i18n.language, t]
  );

  const filterColumns = columns as ColumnDef<BranchListItem, unknown>[];

  const tablePage = useTablePageQuery({
    route: { to: '/branches' },
    defaultTab: 'all',
    currentTab: 'all',
    currentFilters: filters,
    columns: filterColumns,
    feature: 'branches',
    columnSortMapping: BRANCHES_SORT_MAPPING,
    query: branchListPageQuery,
    tabToParams: () => ({}),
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

  const highlight = useUrlHighlight({ to: '/branches', highlightId });

  const isBranchRowClickable = useCallback(
    () => branches.canUpdateBranches,
    [branches.canUpdateBranches]
  );

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<BranchTableRow, unknown> => ({
      tableId: 'branches',
      columns: branches.columns,
      data: branches.data,
      isLoading: branches.isLoading,
      isFetching: branches.isFetching,
      action: branches.action,
      actionPermission: { permission: PERMISSIONS.BRANCHES_CREATE },
      labels: branches.labels,
      isSourceEmpty: tablePage.isSourceEmpty,
      isError: tablePage.isError,
      onRetry: tablePage.refetch,
      advancedFilters: tablePage.advancedFilters,
      onSearchChange: tablePage.onSearchChange,
      onRowClick: branches.handleRowClick,
      isRowClickable: isBranchRowClickable,
      highlightedRowId: highlight.highlightedRowId,
      onHighlightHandled: highlight.onHighlightHandled,
      searchResetToken: highlight.highlightedRowId,
      getRowId: (row) => row.id,
      columnSortMapping: tablePage.tableSort.columnSortMapping,
      onSortingChange: tablePage.tableSort.onSortingChange,
      serverPagination: tablePage.serverPagination
    }),
    [
      branches.action,
      branches.columns,
      branches.data,
      branches.handleRowClick,
      branches.isFetching,
      branches.isLoading,
      branches.labels,
      highlight.highlightedRowId,
      highlight.onHighlightHandled,
      isBranchRowClickable,
      tablePage.advancedFilters,
      tablePage.isError,
      tablePage.isSourceEmpty,
      tablePage.onSearchChange,
      tablePage.refetch,
      tablePage.serverPagination,
      tablePage.tableSort.columnSortMapping,
      tablePage.tableSort.onSortingChange
    ]
  );

  return {
    branches,
    dataTablePageProps
  };
}
