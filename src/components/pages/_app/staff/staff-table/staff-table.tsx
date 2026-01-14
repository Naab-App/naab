import { useTranslation } from 'react-i18next';

import { EditStaffDialog } from './edit-staff-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { StaffHook, StaffMember } from '@/hooks/pages/_app/staff';

interface StaffTableProps {
  staff: StaffHook;
}

interface StaffTableComponentProps {
  props: StaffTableProps;
}

export function StaffTable(props: StaffTableComponentProps) {
  const { t } = useTranslation();
  const tableProps = props.props;

  const dataTableProps = {
    columns: tableProps.staff.columns,
    data: tableProps.staff.data,
    tabs: tableProps.staff.tabs,
    labels: tableProps.staff.labels,
    pageSize: 10,
    tabFilter: tableProps.staff.tabFilter,
    onTabFilterChange: tableProps.staff.handleTabFilterChange,
    onRowClick: tableProps.staff.handleRowClick
  };

  return (
    <>
      <DataTablePage props={dataTableProps} />
      <EditStaffDialog editStaffDialog={tableProps.staff.editStaffDialog} />
    </>
  );
}
