import { AddPatientDialog } from './add-patient-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { PatientsHook } from '@/hooks/pages/_app/patients';

interface PatientsTableProps {
  patients: PatientsHook;
}

interface PatientsTableComponentProps {
  props: PatientsTableProps;
}

export function PatientsTable(props: PatientsTableComponentProps) {
  const tableProps = props.props;

  const dataTableProps = {
    columns: tableProps.patients.columns,
    data: tableProps.patients.data,
    tabs: tableProps.patients.tabs,
    action: tableProps.patients.action ?? undefined,
    labels: tableProps.patients.labels,
    pageSize: 10,
    onRowClick: tableProps.patients.handleRowClick,
    onRowHover: tableProps.patients.handleRowHover,
    tabFilter: tableProps.patients.tabFilter,
    onTabFilterChange: tableProps.patients.handleTabFilterChange
  };

  return (
    <>
      <DataTablePage {...dataTableProps} />
      <AddPatientDialog
        addPatientDialog={tableProps.patients.addPatientDialog}
      />
    </>
  );
}
