import { DeleteStaffDialog } from '@/components/dialogts/pages/_app/staff/staff-dialog/delete-staff-dialog';
import { EditDentistDialog } from '@/components/dialogts/pages/_app/staff/staff-dialog/edit-dentist-dialog';
import { EditStaffDialog } from '@/components/dialogts/pages/_app/staff/staff-dialog/edit-staff-dialog';
import { InviteMemberDialog } from '@/components/dialogts/pages/_app/staff/staff-dialog/invite-member-dialog';
import { StaffTable } from '@/components/pages/_app/staff/staff-table';
import { useStaffPage } from '@/hooks/pages/_app/staff-page';

export function StaffPage() {
  const staffPage = useStaffPage();
  const { staff } = staffPage;

  return (
    <>
      <StaffTable {...staffPage} />
      <EditStaffDialog editStaffDialog={staff.editStaffDialog} />
      <EditDentistDialog editDentistDialog={staff.editDentistDialog} />
      <DeleteStaffDialog deleteStaffDialog={staff.deleteStaffDialog} />
      <InviteMemberDialog inviteMemberDialog={staff.inviteMemberDialog} />
    </>
  );
}
