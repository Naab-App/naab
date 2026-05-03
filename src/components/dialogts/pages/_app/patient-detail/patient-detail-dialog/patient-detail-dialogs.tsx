import type { Dispatch, SetStateAction } from 'react';
import { DeleteInvoiceDialog } from '@/components/dialogts/common/delete-invoice-dialog/delete-invoice-dialog';
import { DeleteVisitDialog } from '@/components/dialogts/common/delete-visit-dialog/delete-visit-dialog';
import { SendSmsDialog } from '@/components/dialogts/common/send-sms-dialog/send-sms-dialog';
import { DeletePatientDialog } from '@/components/dialogts/pages/_app/patient-detail/delete-patient-dialog';
import { AddToFamilyDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/add-to-family-dialog';
import { BulkDeleteAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/bulk-delete-attachments-dialog';
import { DeleteAttachmentDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/delete-attachment-dialog';
import { EditNotesDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/edit-notes-dialog';
import { ImagePreviewDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/image-preview-dialog';
import { PatientHeaderQrDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/patient-header-qr-dialog';
import { DeletePrescriptionDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/prescription-dialog/delete-prescription-dialog';
import { PrescriptionDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/prescription-dialog/prescription-dialog';
import { PriceOverrideDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/price-override-dialog';
import { RefundBalanceDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/refund-balance-dialog';
import { StockItemsDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/stock-items-dialog';
import { UploadAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/upload-attachments-dialog/upload-attachments-dialog';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-dialog/patient-dialog';
import { TreatmentDialog } from '@/components/dialogts/pages/_app/treatments/treatments-dialog/treatment-dialog';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { PatientAttachmentDropLayerHook } from '@/hooks/pages/_app/patient-detail/patient-attachment-drop-layer';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';
import type { PatientInvoicesPageHook } from '@/hooks/pages/_app/patient-detail/patient-invoices-page';
import type { PrescriptionsTableHook } from '@/hooks/pages/_app/patient-detail/prescriptions-table';
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import type { TabPatientInformationPageHook } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import type { TabTeethDiagramHook } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TabVisitHistoryHook } from '@/hooks/pages/_app/patient-detail/tab-visit-history';

interface PatientDetailDialogsProps {
  patientDetail: PatientDetailHook;
  patientHeader: PatientHeaderHook;
  attachmentDropLayer: PatientAttachmentDropLayerHook;
  patientInformationPage: TabPatientInformationPageHook;
  tabTeethDiagram: TabTeethDiagramHook;
  tabVisitHistory: TabVisitHistoryHook;
  patientInvoicesPage: PatientInvoicesPageHook;
  prescriptionsTable: PrescriptionsTableHook;
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
  stockItemsDialogOpen: boolean;
  setStockItemsDialogOpen: Dispatch<SetStateAction<boolean>>;
}

export function PatientDetailDialogs(props: PatientDetailDialogsProps) {
  const patient = props.patientHeader.patient;
  const selectedVisit = props.tabTeethDiagram.diagram.selectedVisit;
  const branchId =
    selectedVisit?.branchId ??
    props.tabTeethDiagram.diagram.branchOptions[0]?.id ??
    '';
  const stockItems = selectedVisit
    ? (props.tabTeethDiagram.stockItemsMap[selectedVisit.id] ?? [])
    : [];

  return (
    <>
      <UploadAttachmentsDialog
        uploadAttachmentsDialogUi={
          props.attachmentDropLayer.uploadAttachmentsDialogUi
        }
      />
      <PatientDialog patientDialog={props.patientDetail.editPatientDialog} />
      <RefundBalanceDialog
        refundBalanceDialog={props.patientInformationPage.refundBalanceDialog}
      />
      <DeletePatientDialog patientHeader={props.patientHeader} />
      <EditNotesDialog patientHeader={props.patientHeader} />
      <SendSmsDialog />
      {patient?.linkToken ? (
        <PatientHeaderQrDialog patientHeader={props.patientHeader} />
      ) : null}
      {patient ? (
        <AddToFamilyDialog
          isOpen={props.patientHeader.isAddToFamilyOpen}
          openNonce={props.patientHeader.addToFamilyOpenNonce}
          patientId={props.patientHeader.patientDetail.patientId}
          currentFamilyId={patient.familyId ?? null}
          onClose={props.patientHeader.closeAddToFamilyDialog}
        />
      ) : null}
      <ImagePreviewDialog
        attachment={
          props.patientInformationPage.attachmentsSection.selectedImage
        }
        open={props.patientInformationPage.attachmentsSection.imageDialogOpen}
        onOpenChange={
          props.patientInformationPage.attachmentsSection.handleDialogClose
        }
        patientAttachments={props.patientInformationPage.patientAttachments}
      />
      <DeleteAttachmentDialog
        patientAttachments={props.patientInformationPage.patientAttachments}
      />
      <BulkDeleteAttachmentsDialog
        attachmentsSection={props.patientInformationPage.attachmentsSection}
        patientAttachments={props.patientInformationPage.patientAttachments}
      />
      <PriceOverrideDialog diagram={props.tabTeethDiagram.diagram} />
      {selectedVisit ? (
        <StockItemsDialog
          open={props.stockItemsDialogOpen}
          onOpenChange={props.setStockItemsDialogOpen}
          branchId={branchId}
          stockItems={stockItems}
          onSelectStockItem={(item, quantity) => {
            props.tabTeethDiagram.handleSelectStockItem(
              selectedVisit.id,
              item,
              quantity
            );
          }}
          onUpdateStockItemQuantity={(stockItemId, quantity) => {
            props.tabTeethDiagram.handleUpdateStockItemQuantity(
              selectedVisit.id,
              stockItemId,
              quantity
            );
          }}
          onRemoveStockItem={(itemId) => {
            props.tabTeethDiagram.handleRemoveStockItem(
              selectedVisit.id,
              itemId
            );
          }}
          t={props.tabTeethDiagram.sidebarVisits.t}
        />
      ) : null}
      <DeleteVisitDialog dialog={props.tabVisitHistory.deleteVisitDialog} />
      <DeleteInvoiceDialog
        deleteInvoiceDialog={props.patientInvoicesPage.deleteInvoiceDialog}
      />
      <PrescriptionDialog
        open={props.prescriptionsTable.dialogOpen}
        onOpenChange={(open) => {
          if (!open) props.prescriptionsTable.closeDialog();
        }}
        patientId={props.patientDetail.patientId}
        prescription={props.prescriptionsTable.editingPrescription}
        onSuccess={props.prescriptionsTable.closeDialog}
      />
      <DeletePrescriptionDialog
        open={!!props.prescriptionsTable.deleteTarget}
        onOpenChange={(open) => {
          if (!open) props.prescriptionsTable.closeDeleteDialog();
        }}
        onConfirm={props.prescriptionsTable.confirmDelete}
      />
      <TreatmentDialog treatmentDialog={props.standaloneTreatmentDialog} />
    </>
  );
}
