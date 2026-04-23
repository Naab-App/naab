import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-table/patient-dialog';
import type { PatientsPageResultHook } from '@/hooks/pages/_app/patients-page';

export function PatientsTable(props: PatientsPageResultHook) {
  return (
    <>
      <DataTablePage
        tableId="patients"
        columns={props.patients.columns}
        data={props.patients.data}
        isLoading={props.patients.isLoading}
        isFetching={props.patients.isFetching}
        tabs={props.patients.tabs}
        action={props.patients.action ?? undefined}
        rowActions={props.patients.rowActions}
        labels={props.patients.labels}
        advancedFilters={props.advancedFilters}
        onSearchChange={props.onSearchChange}
        onRowClick={props.patients.handleRowClick}
        onRowHover={props.patients.handleRowHover}
        tabFilter={props.patients.tabFilter}
        onTabFilterChange={props.patients.handleTabFilterChange}
        columnSortMapping={props.tableSort.columnSortMapping}
        onSortingChange={props.tableSort.onSortingChange}
        manualTabFilter
      />
      <PatientDialog patientDialog={props.patients.patientDialog} />
    </>
  );
}
