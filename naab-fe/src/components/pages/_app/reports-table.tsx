import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { ReportsPageHook } from '@/hooks/pages/_app/reports/reports-page';

interface ReportsTableProps {
  reportsPage: ReportsPageHook;
}

export function ReportsTable(props: ReportsTableProps) {
  return <DataTablePage {...props.reportsPage.dataTablePageProps} />;
}
