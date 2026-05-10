import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { StaffTable } from '@/components/pages/_app/staff/staff-table';
import { useStaffPage } from '@/hooks/pages/_app/staff-page';

const loadEditStaffDialogModule = () =>
  import('@/components/dialogts/pages/_app/staff/staff-table/edit-staff-dialog');

const loadEditDentistDialogModule = () =>
  import('@/components/dialogts/pages/_app/staff/staff-dialog/edit-dentist-dialog');

const loadDeleteStaffDialogModule = () =>
  import('@/components/dialogts/pages/_app/staff/staff-dialog/delete-staff-dialog');

const loadInviteMemberDialogModule = () =>
  import('@/components/dialogts/pages/_app/staff/staff-dialog/invite-member-dialog');

const LazyEditStaffDialog = lazy(() =>
  loadEditStaffDialogModule().then((module) => ({
    default: module.EditStaffDialog
  }))
);
const LazyEditDentistDialog = lazy(() =>
  loadEditDentistDialogModule().then((module) => ({
    default: module.EditDentistDialog
  }))
);
const LazyDeleteStaffDialog = lazy(() =>
  loadDeleteStaffDialogModule().then((module) => ({
    default: module.DeleteStaffDialog
  }))
);
const LazyInviteMemberDialog = lazy(() =>
  loadInviteMemberDialogModule().then((module) => ({
    default: module.InviteMemberDialog
  }))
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
        preloadAfterIdle
        preloadModule={loadEditStaffDialogModule}
        warmMountAfterIdle
      >
        <LazyEditStaffDialog editStaffDialog={staff.editStaffDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={staff.editDentistDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadEditDentistDialogModule}
        warmMountAfterIdle
      >
        <LazyEditDentistDialog editDentistDialog={staff.editDentistDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={staff.deleteStaffDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteStaffDialogModule}
        warmMountAfterIdle
      >
        <LazyDeleteStaffDialog deleteStaffDialog={staff.deleteStaffDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={staff.inviteMemberDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadInviteMemberDialogModule}
        warmMountAfterIdle
      >
        <LazyInviteMemberDialog inviteMemberDialog={staff.inviteMemberDialog} />
      </DeferredLazyRender>
    </>
  );
}
