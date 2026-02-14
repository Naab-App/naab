import { DataTablePage } from '@/components/common/data-table';
import { EditStaffDialog } from '@/components/pages/_app/staff/staff-table/edit-staff-dialog';
import type { DentistsHook } from '@/hooks/pages/_app/dentists';

import { DeleteDentistDialog } from './delete-dentist-dialog';
import { EditDentistDialog } from './edit-dentist-dialog';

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
