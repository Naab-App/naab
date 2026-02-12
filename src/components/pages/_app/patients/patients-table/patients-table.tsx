import { DataTablePage } from '@/components/common/data-table';
import { DeletePatientDialog } from '@/components/pages/_app/patient-detail/delete-patient-dialog';
import type { PatientsHook } from '@/hooks/pages/_app/patients';

import { PatientDialog } from './patient-dialog';
import { TogglePatientStatusDialog } from './toggle-patient-status-dialog';

interface PatientsTableProps {
  patients: PatientsHook;
  onTabPrefetch?: (
    value: Parameters<PatientsHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
}

export function PatientsTable(props: PatientsTableProps) {
  const dataTableProps = {
    tableId: 'patients',
    columns: props.patients.columns,
    data: props.patients.data,
    isFetching: props.patients.isFetching,
    tabs: props.patients.tabs,
    action: props.patients.action ?? undefined,
    rowActions: props.patients.rowActions,
    labels: props.patients.labels,
    filterFields: props.patients.filterFields,
    onRowClick: props.patients.handleRowClick,
    onRowHover: props.patients.handleRowHover,
    tabFilter: props.patients.tabFilter,
    onTabFilterChange: props.patients.handleTabFilterChange,
    onTabPrefetch: props.onTabPrefetch,
    onSearchChange: props.patients.onSearchChange,
    onSortingChange: props.patients.onSortingChange,
    initialSorting: props.patients.initialSorting,
    serverPagination: props.patients.serverPagination
  };

  return (
    <>
      <DataTablePage {...dataTableProps} />
      <PatientDialog patientDialog={props.patients.addPatientDialog} />
      <DeletePatientDialog
        isOpen={props.patients.deletePatientDialog.isOpen}
        onClose={props.patients.deletePatientDialog.closeDialog}
        onConfirm={props.patients.deletePatientDialog.confirmDelete}
        patientName={props.patients.deletePatientDialog.patientName}
        isDeleting={props.patients.deletePatientDialog.isDeleting}
      />
      <PatientDialog patientDialog={props.patients.editPatientDialog} />
      <TogglePatientStatusDialog
        toggleDialog={props.patients.toggleStatusDialog}
      />
    </>
  );
}
