import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { ReportsTableHook } from '@/hooks/pages/_app/reports/reports-table';

interface ReportsTableProps {
  reportsTable: ReportsTableHook;
  isSourceEmpty?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
}

export function ReportsTable(props: ReportsTableProps) {
  return (
    <DataTablePage
      tableId="reports"
      columns={props.reportsTable.columns}
      data={props.reportsTable.data}
      action={props.reportsTable.action}
      rowActions={props.reportsTable.rowActions}
      labels={props.reportsTable.labels}
      isSourceEmpty={props.isSourceEmpty}
      isError={props.isError}
      onRetry={props.onRetry}
      advancedFilters={props.reportsTable.advancedFilters}
      onSearchChange={props.reportsTable.onSearchChange}
      isFetching={props.reportsTable.isFetching}
      isLoading={props.reportsTable.isLoading}
      tabs={props.reportsTable.tabs}
      tabFilter={props.reportsTable.tabFilter}
      onTabFilterChange={props.reportsTable.handleTabFilterChange}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      manualTabFilter
    />
  );
}
