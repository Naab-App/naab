import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { DeletePatientDialog } from '@/components/dialogts/pages/_app/patient-detail/delete-patient-dialog';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-table/patient-dialog';
import { TogglePatientStatusDialog } from '@/components/dialogts/pages/_app/patients/patients-table/toggle-patient-status-dialog';
import type { ServerSortHook } from '@/hooks/common/sorting';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import type { PatientsHook } from '@/hooks/pages/_app/patients';

interface PatientsTableProps {
  patients: PatientsHook;
  advancedFilters: UseAdvancedFiltersReturn;
  onSearchChange: (value: string) => void;
  serverSort: ServerSortHook;
  onTabPrefetch?: (
    value: Parameters<PatientsHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
  showInitialSkeleton?: boolean;
}

export function PatientsTable(props: PatientsTableProps) {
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
        onTabPrefetch={props.onTabPrefetch}
        columnSortMapping={props.serverSort.columnSortMapping}
        onSortingChange={props.serverSort.onSortingChange}
        serverSideTabs
        showInitialSkeleton={props.showInitialSkeleton}
      />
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
