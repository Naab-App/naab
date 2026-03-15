import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { StockBranchFilter } from '@/components/pages/_app/stock/stock-branch-filter/stock-branch-filter';
import type { ServerSortHook } from '@/hooks/common/sorting';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import type { StockHook } from '@/hooks/pages/_app/stock';
import type { StockFiltersHook } from '@/hooks/pages/_app/stock/stock-filters';

interface StockTableProps {
  stock: StockHook;
  stockFilters: StockFiltersHook;
  advancedFilters: UseAdvancedFiltersReturn;
  onSearchChange: (value: string) => void;
  serverSort: ServerSortHook;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
  onTabPrefetch?: (
    value: Parameters<StockHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
  showInitialSkeleton?: boolean;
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
      action={props.stock.action ?? undefined}
      rowActions={props.stock.rowActions}
      labels={props.stock.labels}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      onRowClick={props.stock.handleRowClick}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      tabFilter={props.stock.tabFilter}
      onTabFilterChange={props.stock.handleTabFilterChange}
      onTabPrefetch={props.onTabPrefetch}
      columnSortMapping={props.serverSort.columnSortMapping}
      onSortingChange={props.serverSort.onSortingChange}
      serverSideTabs
      customFilter={
        <StockBranchFilter
          stockFilters={props.stockFilters}
          disabled={props.stock.isFetching}
        />
      }
      showInitialSkeleton={props.showInitialSkeleton}
    />
  );
}
