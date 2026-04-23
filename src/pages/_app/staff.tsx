import { StaffTable } from '@/components/pages/_app/staff/staff-table/staff-table';
import { useStaffPage } from '@/hooks/pages/_app/staff-page';

export function StaffPage() {
  const staffPage = useStaffPage();

  return <StaffTable {...staffPage} />;
}
