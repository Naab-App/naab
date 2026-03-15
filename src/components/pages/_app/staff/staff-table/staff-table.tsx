import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { EditDentistDialog } from '@/components/dialogts/pages/_app/dentists/dentists-table/edit-dentist-dialog';
import { DeleteStaffDialog } from '@/components/dialogts/pages/_app/staff/staff-table/delete-staff-dialog';
import { EditStaffDialog } from '@/components/dialogts/pages/_app/staff/staff-table/edit-staff-dialog';
import { InviteMemberDialog } from '@/components/dialogts/pages/_app/staff/staff-table/invite-member-dialog';
import type { ServerSortHook } from '@/hooks/common/sorting';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import type { StaffHook } from '@/hooks/pages/_app/staff';

interface StaffTableProps {
  staff: StaffHook;
  advancedFilters: UseAdvancedFiltersReturn;
  onSearchChange: (value: string) => void;
  serverSort: ServerSortHook;
  onTabPrefetch?: (
    value: Parameters<StaffHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
  showInitialSkeleton?: boolean;
}

export function StaffTable(props: StaffTableProps) {
  return (
    <>
      <DataTablePage
        tableId="staff"
        columns={props.staff.columns}
        data={props.staff.data}
        isLoading={props.staff.isLoading}
        isFetching={props.staff.isFetching}
        tabs={props.staff.tabs}
        action={props.staff.action}
        rowActions={props.staff.rowActions}
        labels={props.staff.labels}
        tabFilter={props.staff.tabFilter}
        onTabFilterChange={props.staff.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        advancedFilters={props.advancedFilters}
        onSearchChange={props.onSearchChange}
        onRowClick={props.staff.onRowClick}
        columnSortMapping={props.serverSort.columnSortMapping}
        onSortingChange={props.serverSort.onSortingChange}
        serverSideTabs
        showInitialSkeleton={props.showInitialSkeleton}
      />
      <EditStaffDialog editStaffDialog={props.staff.editStaffDialog} />
      <EditDentistDialog editDentistDialog={props.staff.editDentistDialog} />
      <DeleteStaffDialog deleteStaffDialog={props.staff.deleteStaffDialog} />
      <InviteMemberDialog inviteMemberDialog={props.staff.inviteMemberDialog} />
    </>
  );
}
