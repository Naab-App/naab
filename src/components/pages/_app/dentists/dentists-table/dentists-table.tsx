import { AddDentistDialog } from './add-dentist-dialog';
import { EditDentistDialog } from './edit-dentist-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { DentistsHook } from '@/hooks/pages/_app/dentists';

interface DentistsTableProps {
  dentists: DentistsHook;
}

interface DentistsTableComponentProps {
  props: DentistsTableProps;
}

export function DentistsTable(props: DentistsTableComponentProps) {
  const tableProps = props.props;

  const dataTableProps = {
    columns: tableProps.dentists.columns,
    data: tableProps.dentists.data,
    tabs: tableProps.dentists.tabs,
    action: tableProps.dentists.action,
    labels: tableProps.dentists.labels,
    pageSize: 8,
    tabFilter: tableProps.dentists.tabFilter,
    onTabFilterChange: tableProps.dentists.handleTabFilterChange,
    onRowClick: tableProps.dentists.handleRowClick
  };

  return (
    <>
      <DataTablePage props={dataTableProps} />
      <AddDentistDialog
        addDentistDialog={tableProps.dentists.addDentistDialog}
      />
      <EditDentistDialog
        editDentistDialog={tableProps.dentists.editDentistDialog}
      />
    </>
  );
}
