import { DataTablePage } from '@/components/common/data-table';
import { StockBranchFilter } from '@/components/pages/_app/stock/stock-branch-filter';
import type { StockFiltersHook, StockHook } from '@/hooks/pages/_app/stock';

interface StockTableProps {
  stock: StockHook;
  stockFilters: StockFiltersHook;
  onTabPrefetch?: (
    value: Parameters<StockHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
}

export function StockTable(props: StockTableProps) {
  const dataTableProps = {
    tableId: 'stock',
    columns: props.stock.columns,
    data: props.stock.data,
    isFetching: props.stock.isFetching,
    tabs: props.stock.tabs,
    action: props.stock.action ?? undefined,
    rowActions: props.stock.rowActions,
    labels: props.stock.labels,
    filterFields: props.stock.filterFields,
    onRowClick: props.stock.handleRowClick,
    tabFilter: props.stock.tabFilter,
    onTabFilterChange: props.stock.handleTabFilterChange,
    onTabPrefetch: props.onTabPrefetch,
    onSearchChange: props.stock.onSearchChange,
    onSortingChange: props.stock.onSortingChange,
    initialSorting: props.stock.initialSorting,
    customFilter: (
      <StockBranchFilter
        stockFilters={props.stockFilters}
        disabled={props.stock.isFetching}
      />
    ),
    serverPagination: props.stock.serverPagination
  };

  return <DataTablePage {...dataTableProps} />;
}
