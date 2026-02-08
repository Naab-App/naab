import { DataTablePage } from '@/components/common/data-table';
import type { ReportsTableHook } from '@/hooks/pages/_app/reports/reports-table';

interface ReportsTableProps {
  reportsTable: ReportsTableHook;
}

export function ReportsTable(props: ReportsTableProps) {
  return (
    <DataTablePage
      tableId="reports"
      columns={props.reportsTable.columns}
      data={props.reportsTable.data}
      action={props.reportsTable.action ?? undefined}
      labels={props.reportsTable.labels}
      isFetching={props.reportsTable.isFetching}
      isLoading={props.reportsTable.isLoading}
      searchFields={props.reportsTable.searchFields}
      serverPagination={props.reportsTable.serverPagination}
    />
  );
}
