import { AddPatientDialog } from './add-patient-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { PatientsHook } from '@/hooks/pages/_app/patients';

interface PatientsTableProps {
  patients: PatientsHook;
}

export function PatientsTable(props: PatientsTableProps) {
  const dataTableProps = {
    tableId: 'patients',
    columns: props.patients.columns,
    data: props.patients.data,
    tabs: props.patients.tabs,
    action: props.patients.action ?? undefined,
    labels: props.patients.labels,
    pageSize: 10,
    onRowClick: props.patients.handleRowClick,
    onRowHover: props.patients.handleRowHover,
    tabFilter: props.patients.tabFilter,
    onTabFilterChange: props.patients.handleTabFilterChange,
    onSearchChange: props.patients.onSearchChange,
    onSortingChange: props.patients.onSortingChange,
    initialSorting: props.patients.initialSorting
  };

  return (
    <>
      <DataTablePage {...dataTableProps} />
      <AddPatientDialog addPatientDialog={props.patients.addPatientDialog} />
    </>
  );
}
