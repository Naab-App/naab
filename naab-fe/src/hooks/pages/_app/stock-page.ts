import { useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  type GetStockItemsQueryParams,
  type StockItemListItem,
  type StockSortBy,
  stockListPageQuery
} from '@/lib/convex/data/stock';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import {
  type StockHook,
  type StockStatusTab,
  buildStockColumns,
  useStock
} from '@/hooks/pages/_app/stock';
import { useRestockDialog } from '@/hooks/pages/_app/stock/restock-dialog';
import { useStockFilters } from '@/hooks/pages/_app/stock/stock-filters';

const COLUMN_SORT_MAPPING: ColumnSortMapping<StockSortBy> = {
  name: 'name',
  quantity: { field: 'quantity', type: 'number' },
  assetValue: { field: 'assetValue', type: 'number' },
  status: { field: 'quantity', type: 'number' }
};

const DEFAULT_TAB_FILTER: StockStatusTab = 'all';

function stockTabToParams(
  tab: StockStatusTab
): Partial<GetStockItemsQueryParams> {
  if (tab !== 'all') {
    return { status: tab as GetStockItemsQueryParams['status'] };
  }

  return {};
}

type StockTableRow = StockHook['data'][number];

export type StockPageHook = ReturnType<typeof useStockPage>;

export function useStockPage() {
  const { t } = useTranslation();
  const { tab, filters, highlightId } = useSearch({
    from: '/_app/stock'
  });
  const tabFilter = (tab ?? DEFAULT_TAB_FILTER) as StockStatusTab;
  const columns = useMemo(() => buildStockColumns(t), [t]);
  const restockDialog = useRestockDialog();
  const stockFilters = useStockFilters();

  const filterColumns = columns as ColumnDef<StockItemListItem, unknown>[];

  const tablePage = useTablePageQuery({
    route: { to: '/stock' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter,
    currentFilters: filters,
    columns: filterColumns,
    feature: 'stock',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: stockListPageQuery,
    tabToParams: stockTabToParams,
    sourceScopeParams: {},
    serverPagination: true,
    extraParams: stockFilters.branchIdForConvexList
      ? { branchId: stockFilters.branchIdForConvexList }
      : undefined
  });

  const stock = useStock({
    stockData: tablePage.data,
    isStockCatalogEmpty: tablePage.isSourceEmpty === true,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    onRestockClick: (item) =>
      restockDialog.handleOpenWithItem(
        {
          id: item.id,
          name: item.name,
          assetValue: Number(item.assetValue) || 0
        },
        stockFilters.restockTargetBranchId
      ),
    tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    columns
  });

  const highlight = useUrlHighlight({ to: '/stock', highlightId });

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<StockTableRow, unknown, StockStatusTab> => ({
      tableId: 'stock',
      columns: stock.columns,
      data: stock.data,
      isLoading: stock.isLoading,
      isFetching: stock.isFetching,
      tabs: stock.tabs,
      action: stock.action,
      actionPermission: { permission: PERMISSIONS.STOCK_CREATE },
      rowActions: stock.rowActions,
      labels: stock.labels,
      isSourceEmpty: tablePage.isSourceEmpty,
      isError: tablePage.isError,
      onRetry: tablePage.refetch,
      advancedFilters: tablePage.advancedFilters,
      onSearchChange: tablePage.onSearchChange,
      onRowClick: stock.handleRowClick,
      onRowHover: stock.handleRowHover,
      isRowClickable: stock.isRowClickable,
      highlightedRowId: highlight.highlightedRowId,
      onHighlightHandled: highlight.onHighlightHandled,
      searchResetToken: highlight.highlightedRowId,
      getRowId: (row) => row.id,
      tabFilter: stock.tabFilter,
      onTabFilterChange: stock.handleTabFilterChange,
      columnSortMapping: tablePage.tableSort.columnSortMapping,
      onSortingChange: tablePage.tableSort.onSortingChange,
      serverPagination: tablePage.serverPagination,
      manualTabFilter: true
    }),
    [
      highlight.highlightedRowId,
      highlight.onHighlightHandled,
      stock.action,
      stock.columns,
      stock.data,
      stock.handleRowClick,
      stock.handleRowHover,
      stock.handleTabFilterChange,
      stock.isFetching,
      stock.isLoading,
      stock.isRowClickable,
      stock.labels,
      stock.rowActions,
      stock.tabFilter,
      stock.tabs,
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
    stockFilters,
    dataTablePageProps,
    restockDialog
  };
}
