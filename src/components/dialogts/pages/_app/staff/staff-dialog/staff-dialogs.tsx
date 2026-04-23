import { DeleteStaffDialog } from '@/components/dialogts/pages/_app/staff/staff-dialog/delete-staff-dialog';
import { EditDentistDialog } from '@/components/dialogts/pages/_app/staff/staff-dialog/edit-dentist-dialog';
import { EditStaffDialog } from '@/components/dialogts/pages/_app/staff/staff-dialog/edit-staff-dialog';
import { InviteMemberDialog } from '@/components/dialogts/pages/_app/staff/staff-dialog/invite-member-dialog';
import type { StaffPageResultHook } from '@/hooks/pages/_app/staff-page';

interface StaffDialogsProps {
  staffPage: StaffPageResultHook;
}

export function StaffDialogs(props: StaffDialogsProps) {
  return (
    <>
      <EditStaffDialog editStaffDialog={props.staffPage.staff.editStaffDialog} />
      <EditDentistDialog
        editDentistDialog={props.staffPage.staff.editDentistDialog}
      />
      <DeleteStaffDialog
        deleteStaffDialog={props.staffPage.staff.deleteStaffDialog}
      />
      <InviteMemberDialog
        inviteMemberDialog={props.staffPage.staff.inviteMemberDialog}
      />
    </>
  );
}
