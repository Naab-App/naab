import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { DeletePrescriptionDialog } from '@/components/dialogts/pages/_app/patients/patient-detail/prescription-dialog/delete-prescription-dialog';
import { PrescriptionDialog } from '@/components/dialogts/pages/_app/patients/patient-detail/prescription-dialog/prescription-dialog';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePrescriptionsTable } from '@/hooks/pages/_app/patient-detail/prescriptions-table';

interface TabPrescriptionsProps {
  patientDetail: PatientDetailHook;
}

export function TabPrescriptions(props: TabPrescriptionsProps) {
  const prescriptionsTable = usePrescriptionsTable({
    patientDetail: props.patientDetail
  });

  return (
    <>
      <DataTablePage
        tableId="patient-prescriptions"
        columns={prescriptionsTable.columns}
        data={prescriptionsTable.data}
        isLoading={prescriptionsTable.isLoading}
        isFetching={prescriptionsTable.isFetching}
        tabs={prescriptionsTable.tabs}
        action={prescriptionsTable.action}
        rowActions={prescriptionsTable.rowActions}
        labels={prescriptionsTable.labels}
        advancedFilters={prescriptionsTable.advancedFilters}
        onSearchChange={prescriptionsTable.onSearchChange}
        tabFilter={prescriptionsTable.tabFilter}
        onTabFilterChange={prescriptionsTable.handleTabFilterChange}
        columnSortMapping={prescriptionsTable.serverSort.columnSortMapping}
        onSortingChange={prescriptionsTable.serverSort.onSortingChange}
        containerClassName="px-0"
        serverSideTabs
      />
      <PrescriptionDialog
        open={prescriptionsTable.dialogOpen}
        onOpenChange={(open) => {
          if (!open) prescriptionsTable.closeDialog();
        }}
        patientId={props.patientDetail.patientId}
        prescription={prescriptionsTable.editingPrescription}
        onSuccess={prescriptionsTable.closeDialog}
      />
      <DeletePrescriptionDialog
        open={!!prescriptionsTable.deleteTarget}
        onOpenChange={(open) => {
          if (!open) prescriptionsTable.closeDeleteDialog();
        }}
        onConfirm={prescriptionsTable.confirmDelete}
      />
    </>
  );
}
