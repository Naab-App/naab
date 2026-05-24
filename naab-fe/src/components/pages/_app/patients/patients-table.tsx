import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { PatientsPageHook } from '@/hooks/pages/_app/patients-page';

interface PatientsTableProps {
  patientsPage: PatientsPageHook;
}

export function PatientsTable(props: PatientsTableProps) {
  return <DataTablePage {...props.patientsPage.dataTablePageProps} />;
}
