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
        labels={props.dentists.labels}
        onRowClick={props.dentists.handleRowClick}
        onSearchChange={props.dentists.onSearchChange}
        onSortingChange={props.dentists.onSortingChange}
        initialSorting={props.dentists.initialSorting}
      />
      <EditDentistDialog editDentistDialog={props.dentists.editDentistDialog} />
    </>
  );
}
