import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { PrescriptionsTableHook } from '@/hooks/pages/_app/patient-detail/prescriptions-table';

interface TabPrescriptionsProps {
  prescriptionsTable: PrescriptionsTableHook;
}

export function TabPrescriptions(props: TabPrescriptionsProps) {
  return (
    <DataTablePage {...props.prescriptionsTable.dataTablePageProps} />
  );
}
