import { DataTablePage } from '@/components/common/data-table';
import type { StaffHook } from '@/hooks/pages/_app/staff';

import { DeleteStaffDialog } from './delete-staff-dialog';
import { EditStaffDialog } from './edit-staff-dialog';
import { InviteMemberDialog } from './invite-member-dialog';

interface StaffTableProps {
  staff: StaffHook;
  onTabPrefetch?: (
    value: Parameters<StaffHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
}

export function StaffTable(props: StaffTableProps) {
  return (
    <>
      <DataTablePage
        tableId="staff"
        columns={props.staff.columns}
        data={props.staff.data}
        isFetching={props.staff.isFetching}
        tabs={props.staff.tabs}
        action={props.staff.action}
        rowActions={props.staff.rowActions}
        labels={props.staff.labels}
        filterFields={props.staff.filterFields}
        tabFilter={props.staff.tabFilter}
        onTabFilterChange={props.staff.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        customFilterFn={props.staff.customFilterFn}
        searchFields={props.staff.searchFields}
        onSortingChange={props.staff.onSortingChange}
        initialSorting={props.staff.initialSorting}
        serverPagination={props.staff.serverPagination}
      />
      <EditStaffDialog editStaffDialog={props.staff.editStaffDialog} />
      <DeleteStaffDialog deleteStaffDialog={props.staff.deleteStaffDialog} />
      <InviteMemberDialog inviteMemberDialog={props.staff.inviteMemberDialog} />
    </>
  );
}
