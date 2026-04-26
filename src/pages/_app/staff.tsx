import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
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
      <DeferredLazyRender
        isOpen={staff.editStaffDialog.isOpen}
        keepMountedAfterOpen
      >
        <LazyEditStaffDialog editStaffDialog={staff.editStaffDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={staff.editDentistDialog.isOpen}
        keepMountedAfterOpen
      >
        <LazyEditDentistDialog editDentistDialog={staff.editDentistDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={staff.deleteStaffDialog.isOpen}
        keepMountedAfterOpen
      >
        <LazyDeleteStaffDialog deleteStaffDialog={staff.deleteStaffDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={staff.inviteMemberDialog.isOpen}
        keepMountedAfterOpen
      >
        <LazyInviteMemberDialog inviteMemberDialog={staff.inviteMemberDialog} />
      </DeferredLazyRender>
    </>
  );
}
