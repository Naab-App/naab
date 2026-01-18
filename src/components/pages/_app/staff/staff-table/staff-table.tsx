import { DeleteStaffDialog } from './delete-staff-dialog';
import { EditStaffDialog } from './edit-staff-dialog';
import { InviteMemberDialog } from './invite-member-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { StaffHook } from '@/hooks/pages/_app/staff';

interface StaffTableProps {
  staff: StaffHook;
}

interface StaffTableComponentProps {
  props: StaffTableProps;
}

export function StaffTable(props: StaffTableComponentProps) {
  const tableProps = props.props;

  const dataTableProps = {
    columns: tableProps.staff.columns,
    data: tableProps.staff.data,
    tabs: tableProps.staff.tabs,
    action: tableProps.staff.action,
    labels: tableProps.staff.labels,
    pageSize: 8,
    tabFilter: tableProps.staff.tabFilter,
    onTabFilterChange: tableProps.staff.handleTabFilterChange,
    onRowClick: tableProps.staff.handleRowClick,
    customFilterFn: tableProps.staff.customFilterFn
  };

  return (
    <>
      <DataTablePage props={dataTableProps} />
      <EditStaffDialog editStaffDialog={tableProps.staff.editStaffDialog} />
      <DeleteStaffDialog
        deleteStaffDialog={tableProps.staff.deleteStaffDialog}
      />
      <InviteMemberDialog
        inviteMemberDialog={tableProps.staff.inviteMemberDialog}
      />
    </>
  );
}
