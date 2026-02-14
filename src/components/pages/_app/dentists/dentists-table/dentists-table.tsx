import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { DeleteDentistDialog } from '@/components/dialogts/pages/_app/dentists/dentists-table/delete-dentist-dialog';
import { EditDentistDialog } from '@/components/dialogts/pages/_app/dentists/dentists-table/edit-dentist-dialog';
import { EditStaffDialog } from '@/components/dialogts/pages/_app/staff/staff-table/edit-staff-dialog';
import type { DentistsHook } from '@/hooks/pages/_app/dentists';

interface DentistsTableProps {
  dentists: DentistsHook;
  onTabPrefetch?: (
    value: Parameters<DentistsHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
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
        rowActions={props.dentists.rowActions}
        labels={props.dentists.labels}
        filterFields={props.dentists.filterFields}
        tabFilter={props.dentists.tabFilter}
        onTabFilterChange={props.dentists.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        onRowClick={props.dentists.handleRowClick}
        onSearchChange={props.dentists.onSearchChange}
        onSortingChange={props.dentists.onSortingChange}
        initialSorting={props.dentists.initialSorting}
        customFilterFn={props.dentists.customFilterFn}
        serverPagination={props.dentists.serverPagination}
      />
      <EditDentistDialog editDentistDialog={props.dentists.editDentistDialog} />
      <DeleteDentistDialog
        deleteDentistDialog={props.dentists.deleteDentistDialog}
      />
      <EditStaffDialog editStaffDialog={props.dentists.editStaffDialog} />
    </>
  );
}
