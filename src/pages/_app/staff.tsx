import { Suspense, lazy } from 'react';
import { StaffTable } from '@/components/pages/_app/staff/staff-table';
import { useStaffPage } from '@/hooks/pages/_app/staff-page';

const LazyEditStaffDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/staff/staff-dialog/edit-staff-dialog').then(
    (module) => ({
      default: module.EditStaffDialog
    })
  )
);
const LazyEditDentistDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/staff/staff-dialog/edit-dentist-dialog').then(
    (module) => ({
      default: module.EditDentistDialog
    })
  )
);
const LazyDeleteStaffDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/staff/staff-dialog/delete-staff-dialog').then(
    (module) => ({
      default: module.DeleteStaffDialog
    })
  )
);
const LazyInviteMemberDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/staff/staff-dialog/invite-member-dialog').then(
    (module) => ({
      default: module.InviteMemberDialog
    })
  )
);

export function StaffPage() {
  const staffPage = useStaffPage();
  const { staff } = staffPage;

  return (
    <>
      <StaffTable {...staffPage} />
      <Suspense fallback={null}>
        <LazyEditStaffDialog editStaffDialog={staff.editStaffDialog} />
        <LazyEditDentistDialog editDentistDialog={staff.editDentistDialog} />
        <LazyDeleteStaffDialog deleteStaffDialog={staff.deleteStaffDialog} />
        <LazyInviteMemberDialog inviteMemberDialog={staff.inviteMemberDialog} />
      </Suspense>
    </>
  );
}
