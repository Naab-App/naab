import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { StockBranchFilter } from '@/components/pages/_app/stock/stock-branch-filter';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { StockHook } from '@/hooks/pages/_app/stock';
import type { StockFiltersHook } from '@/hooks/pages/_app/stock/stock-filters';

interface StockTableProps {
  stock: StockHook;
  stockFilters: StockFiltersHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
  serverPagination?: ServerPaginationConfig;
  isSourceEmpty?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
}

export function StockTable(props: StockTableProps) {
  return (
    <DataTablePage
      tableId="stock"
      columns={props.stock.columns}
      data={props.stock.data}
      isLoading={props.stock.isLoading}
      isFetching={props.stock.isFetching}
      tabs={props.stock.tabs}
      action={props.stock.action}
      actionPermission={{ permission: PERMISSIONS.STOCK_CREATE }}
      rowActions={props.stock.rowActions}
      labels={props.stock.labels}
      isSourceEmpty={props.isSourceEmpty}
      isError={props.isError}
      onRetry={props.onRetry}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      onRowClick={props.stock.handleRowClick}
      onRowHover={props.stock.handleRowHover}
      isRowClickable={props.stock.isRowClickable}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      tabFilter={props.stock.tabFilter}
      onTabFilterChange={props.stock.handleTabFilterChange}
      columnSortMapping={props.tableSort.columnSortMapping}
      onSortingChange={props.tableSort.onSortingChange}
      serverPagination={props.serverPagination}
      manualTabFilter
      customFilter={
        props.stockFilters.isSingleBranchMode ? null : (
          <StockBranchFilter
            stockFilters={props.stockFilters}
            disabled={props.stock.isFetching}
          />
        )
      }
    />
  );
}
