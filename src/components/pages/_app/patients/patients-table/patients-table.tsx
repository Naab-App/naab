import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { SendSmsDialog } from '@/components/dialogts/common/send-sms-dialog/send-sms-dialog';
import { AddToFamilyDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/add-to-family-dialog';
import { UploadAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/upload-attachments-dialog/upload-attachments-dialog';
import { PatientQrDialog } from '@/components/dialogts/pages/_app/patient-qr-dialog';
import { PERMISSIONS } from '@/constants/core/permissions';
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
        actionPermission={{ permission: PERMISSIONS.PATIENTS_CREATE }}
        rowActions={props.patients.rowActions}
        labels={props.patients.labels}
        isSourceEmpty={props.isSourceEmpty}
        advancedFilters={props.advancedFilters}
        onSearchChange={props.onSearchChange}
        onRowClick={props.patients.handleRowClick}
        tabFilter={props.patients.tabFilter}
        onTabFilterChange={props.patients.handleTabFilterChange}
        columnSortMapping={props.tableSort.columnSortMapping}
        onSortingChange={props.tableSort.onSortingChange}
        manualTabFilter
      />
      <SendSmsDialog />
      <PatientQrDialog
        open={props.patients.qrDialog.isOpen}
        linkToken={props.patients.qrDialog.patient?.linkToken ?? null}
        linkCode={props.patients.qrDialog.patient?.linkCode ?? null}
        onOpenChange={props.patients.qrDialog.handleOpenChange}
      />
      <UploadAttachmentsDialog
        uploadAttachmentsDialogUi={props.patients.uploadAttachmentsDialogUi}
      />
      {props.patients.addToFamilyDialog.patient ? (
        <AddToFamilyDialog
          isOpen={props.patients.addToFamilyDialog.isOpen}
          openNonce={props.patients.addToFamilyDialog.openNonce}
          patientId={props.patients.addToFamilyDialog.patient.id}
          currentFamilyId={
            props.patients.addToFamilyDialog.patient.familyId ?? null
          }
          onClose={props.patients.addToFamilyDialog.closeDialog}
        />
      ) : null}
    </>
  );
}
