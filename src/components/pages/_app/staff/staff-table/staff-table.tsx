import { DeleteStaffDialog } from './delete-staff-dialog';
import { EditStaffDialog } from './edit-staff-dialog';
import { InviteMemberDialog } from './invite-member-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { StaffHook } from '@/hooks/pages/_app/staff';

interface StaffTableProps {
  staff: StaffHook;
}

export function StaffTable(props: StaffTableProps) {
  return (
    <>
      <DataTablePage
        tableId="staff"
        columns={props.staff.columns}
        data={props.staff.data}
        tabs={props.staff.tabs}
        action={props.staff.action}
        labels={props.staff.labels}
        pageSize={10}
        tabFilter={props.staff.tabFilter}
        onTabFilterChange={props.staff.handleTabFilterChange}
        onRowClick={props.staff.handleRowClick}
        customFilterFn={props.staff.customFilterFn}
        searchFields={props.staff.searchFields}
      />
      <EditStaffDialog editStaffDialog={props.staff.editStaffDialog} />
      <DeleteStaffDialog deleteStaffDialog={props.staff.deleteStaffDialog} />
      <InviteMemberDialog inviteMemberDialog={props.staff.inviteMemberDialog} />
    </>
  );
}
