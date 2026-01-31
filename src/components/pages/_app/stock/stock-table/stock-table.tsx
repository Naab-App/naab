import { DataTablePage } from '@/components/common/data-table';
import { StockBranchFilter } from '@/components/pages/_app/stock/stock-branch-filter';
import type { StockFiltersHook, StockHook } from '@/hooks/pages/_app/stock';

interface StockTableProps {
  stock: StockHook;
  stockFilters: StockFiltersHook;
}

export function StockTable(props: StockTableProps) {
  const dataTableProps = {
    tableId: 'stock',
    columns: props.stock.columns,
    data: props.stock.data,
    tabs: props.stock.tabs,
    action: props.stock.action ?? undefined,
    labels: props.stock.labels,
    pageSize: 10,
    onRowClick: props.stock.handleRowClick,
    onRowHover: props.stock.handleRowHover,
    tabFilter: props.stock.tabFilter,
    onTabFilterChange: props.stock.handleTabFilterChange,
    onSearchChange: props.stock.onSearchChange,
    onSortingChange: props.stock.onSortingChange,
    initialSorting: props.stock.initialSorting,
    customFilter: <StockBranchFilter stockFilters={props.stockFilters} />
  };

  return <DataTablePage {...dataTableProps} />;
}
