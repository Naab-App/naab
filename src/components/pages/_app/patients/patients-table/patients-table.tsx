import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { SendSmsDialog } from '@/components/dialogts/common/send-sms-dialog/send-sms-dialog';
import { DeletePatientDialog } from '@/components/dialogts/pages/_app/patient-detail/delete-patient-dialog';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-table/patient-dialog';
import { TogglePatientStatusDialog } from '@/components/dialogts/pages/_app/patients/patients-table/toggle-patient-status-dialog';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ServerSortHook } from '@/hooks/common/sorting';
import type { PatientsHook } from '@/hooks/pages/_app/patients';

interface PatientsTableProps {
  patients: PatientsHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  serverSort: ServerSortHook;
  onTabPrefetch?: (
    value: Parameters<PatientsHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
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
        manualTabFilter
      />
      <PatientDialog patientDialog={props.patients.patientDialog} />
      <DeletePatientDialog
        isOpen={props.patients.deletePatientDialog.isOpen}
        onClose={props.patients.deletePatientDialog.closeDialog}
        onConfirm={props.patients.deletePatientDialog.confirmDelete}
        patientName={props.patients.deletePatientDialog.patientName}
        isDeleting={props.patients.deletePatientDialog.isDeleting}
      />
      <TogglePatientStatusDialog
        toggleDialog={props.patients.toggleStatusDialog}
      />
      <SendSmsDialog />
    </>
  );
}
