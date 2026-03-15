import { DataTablePage } from '@/components/common/data-table/data-table-page';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import type { ReportsTableHook } from '@/hooks/pages/_app/reports/reports-table';

const EMPTY_SORT_MAPPING: ColumnSortMapping = {};

interface ReportsTableProps {
  reportsTable: ReportsTableHook;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
  onTabPrefetch?: (
    value: Parameters<ReportsTableHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
  showInitialSkeleton?: boolean;
}

export function ReportsTable(props: ReportsTableProps) {
  return (
    <DataTablePage
      tableId="reports"
      columns={props.reportsTable.columns}
      data={props.reportsTable.data}
      action={props.reportsTable.action ?? undefined}
      rowActions={props.reportsTable.rowActions}
      labels={props.reportsTable.labels}
      advancedFilters={props.reportsTable.advancedFilters}
      onSearchChange={props.reportsTable.onSearchChange}
      isFetching={props.reportsTable.isFetching}
      isLoading={props.reportsTable.isLoading}
      tabs={props.reportsTable.tabs}
      tabFilter={props.reportsTable.tabFilter}
      onTabFilterChange={props.reportsTable.handleTabFilterChange}
      onTabPrefetch={props.onTabPrefetch}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      columnSortMapping={EMPTY_SORT_MAPPING}
      serverSideTabs
      showInitialSkeleton={props.showInitialSkeleton}
    />
  );
}
