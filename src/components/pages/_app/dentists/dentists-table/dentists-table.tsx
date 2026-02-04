import { EditDentistDialog } from './edit-dentist-dialog';
import { DataTablePage } from '@/components/common/data-table';
import { EditStaffDialog } from '@/components/pages/_app/staff/staff-table/edit-staff-dialog';
import type { DentistsHook } from '@/hooks/pages/_app/dentists';

interface DentistsTableProps {
  dentists: DentistsHook;
}

export function DentistsTable(props: DentistsTableProps) {
  return (
    <>
      <DataTablePage
        tableId="dentists"
        columns={props.dentists.columns}
        data={props.dentists.data}
        isFetching={props.dentists.isFetching}
        tabs={props.dentists.tabs}
        labels={props.dentists.labels}
        tabFilter={props.dentists.tabFilter}
        onTabFilterChange={props.dentists.handleTabFilterChange}
        onRowClick={props.dentists.handleRowClick}
        onSearchChange={props.dentists.onSearchChange}
        onSortingChange={props.dentists.onSortingChange}
        initialSorting={props.dentists.initialSorting}
        customFilterFn={props.dentists.customFilterFn}
        serverPagination={props.dentists.serverPagination}
      />
      <EditDentistDialog editDentistDialog={props.dentists.editDentistDialog} />
      <EditStaffDialog editStaffDialog={props.dentists.editStaffDialog} />
    </>
  );
}
