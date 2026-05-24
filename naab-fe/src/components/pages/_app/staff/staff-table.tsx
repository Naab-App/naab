import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { StaffPageHook } from '@/hooks/pages/_app/staff-page';

interface StaffTableProps {
  staffPage: StaffPageHook;
}

export function StaffTable(props: StaffTableProps) {
  return <DataTablePage {...props.staffPage.dataTablePageProps} />;
}
