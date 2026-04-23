import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { DeletePrescriptionDialog } from '@/components/dialogts/pages/_app/patients/patient-detail/prescription-dialog/delete-prescription-dialog';
import { PrescriptionDialog } from '@/components/dialogts/pages/_app/patients/patient-detail/prescription-dialog/prescription-dialog';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientPrescriptionsPage } from '@/hooks/pages/_app/patient-detail/patient-prescriptions-page';
import { usePrescriptionsTable } from '@/hooks/pages/_app/patient-detail/prescriptions-table';

interface TabPrescriptionsProps {
  patientDetail: PatientDetailHook;
}

export function TabPrescriptions(props: TabPrescriptionsProps) {
  const patientPrescriptionsPage = usePatientPrescriptionsPage({
    patientDetail: props.patientDetail
  });
  const prescriptionsTable = usePrescriptionsTable({
    patientDetail: props.patientDetail,
    ...patientPrescriptionsPage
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
        tabFilter={prescriptionsTable.tabFilter}
        onTabFilterChange={prescriptionsTable.handleTabFilterChange}
        containerClassName="px-0"
        searchFields={['clinicalDiagnosis', 'dentistName', 'status']}
        initialSorting={[{ id: 'createdAt', desc: true }]}
        savedFiltersFeature="prescriptions"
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
