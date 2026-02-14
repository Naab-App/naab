import { DataTablePage } from '@/components/common/data-table/data-table-page';
import type { ReportsTableHook } from '@/hooks/pages/_app/reports/reports-table';

interface ReportsTableProps {
  reportsTable: ReportsTableHook;
  onTabPrefetch?: (
    value: Parameters<ReportsTableHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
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
      filterFields={props.reportsTable.filterFields}
      isFetching={props.reportsTable.isFetching}
      isLoading={props.reportsTable.isLoading}
      tabs={props.reportsTable.tabs}
      tabFilter={props.reportsTable.tabFilter}
      onTabFilterChange={props.reportsTable.handleTabFilterChange}
      onTabPrefetch={props.onTabPrefetch}
      onSearchChange={props.reportsTable.onSearchChange}
      serverPagination={props.reportsTable.serverPagination}
    />
  );
}
