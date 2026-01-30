import { DataTablePage } from '@/components/common/data-table';
import type { StockHook } from '@/hooks/pages/_app/stock';

interface StockTableProps {
  stock: StockHook;
}

export function StockTable(props: StockTableProps) {
  const dataTableProps = {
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
    initialSorting: props.stock.initialSorting
  };

  return <DataTablePage {...dataTableProps} />;
}
