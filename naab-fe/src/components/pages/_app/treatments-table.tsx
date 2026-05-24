import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { TreatmentsPageHook } from '@/hooks/pages/_app/treatments-page';

interface TreatmentsTableProps {
  treatmentsPage: TreatmentsPageHook;
}

export function TreatmentsTable(props: TreatmentsTableProps) {
  return <DataTablePage {...props.treatmentsPage.dataTablePageProps} />;
}
