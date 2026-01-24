import { AddDentistDialog } from './add-dentist-dialog';
import { EditDentistDialog } from './edit-dentist-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { DentistsHook } from '@/hooks/pages/_app/dentists';

interface DentistsTableProps {
  dentists: DentistsHook;
}

export function DentistsTable(props: DentistsTableProps) {
  return (
    <>
      <DataTablePage
        columns={props.dentists.columns}
        data={props.dentists.data}
        tabs={props.dentists.tabs}
        action={props.dentists.action}
        labels={props.dentists.labels}
        filtersConfig={props.dentists.filtersConfig}
        tabFilter={props.dentists.tabFilter}
        onTabFilterChange={props.dentists.handleTabFilterChange}
        onRowClick={props.dentists.handleRowClick}
      />
      <AddDentistDialog addDentistDialog={props.dentists.addDentistDialog} />
      <EditDentistDialog editDentistDialog={props.dentists.editDentistDialog} />
    </>
  );
}
