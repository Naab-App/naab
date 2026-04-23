import { StaffDialogs } from '@/components/dialogts/pages/_app/staff/staff-dialog/staff-dialogs';
import { StaffTable } from '@/components/pages/_app/staff/staff-table';
import { useStaffPage } from '@/hooks/pages/_app/staff-page';

export function StaffPage() {
  const staffPage = useStaffPage();

  return (
    <>
      <StaffTable {...staffPage} />
      <StaffDialogs staffPage={staffPage} />
    </>
  );
}
