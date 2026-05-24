import type { PatientDetailHook, PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import type { PatientInvoicesTableHook } from '@/hooks/pages/_app/patient-detail/invoices-table';
import type { PrescriptionsTableHook } from '@/hooks/pages/_app/patient-detail/prescriptions-table';
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import type { TabPatientInformationPageHook } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import type { TabTeethDiagramHook } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TabVisitHistoryHook } from '@/hooks/pages/_app/patient-detail/tab-visit-history';

export interface PatientTabsParams {
  patientDetail: PatientDetailHook;
  patientInformationPage: TabPatientInformationPageHook;
  tabTeethDiagram: TabTeethDiagramHook;
  tabVisitHistory: TabVisitHistoryHook;
  patientInvoicesTable: PatientInvoicesTableHook;
  prescriptionsTable: PrescriptionsTableHook;
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
}

export function arePatientTabsPropsEqual(
  prev: PatientTabsParams,
  next: PatientTabsParams
) {
  if (
    prev.patientDetail.activeTab !== next.patientDetail.activeTab ||
    prev.patientDetail.tabAccessRights !== next.patientDetail.tabAccessRights ||
    prev.patientDetail.setActiveTab !== next.patientDetail.setActiveTab
  ) {
    return false;
  }

  switch (prev.patientDetail.activeTab) {
    case 'patient-information':
      return arePatientInformationPagesEqual(
        prev.patientInformationPage,
        next.patientInformationPage
      );
    case 'teeth-diagram':
      return (
        prev.tabTeethDiagram === next.tabTeethDiagram &&
        prev.standaloneTreatmentDialog === next.standaloneTreatmentDialog &&
        prev.onOpenStockDialog === next.onOpenStockDialog &&
        prev.onPrefetchEquipmentStockDialog ===
          next.onPrefetchEquipmentStockDialog
      );
    case 'visit-history':
      return (
        prev.patientDetail.patientId === next.patientDetail.patientId &&
        prev.patientDetail.patient === next.patientDetail.patient &&
        prev.tabVisitHistory === next.tabVisitHistory
      );
    case 'invoices':
      return prev.patientInvoicesTable === next.patientInvoicesTable;
    case 'prescriptions':
      return prev.prescriptionsTable === next.prescriptionsTable;
    default:
      return false;
  }
}

function arePatientInformationPagesEqual(
  prev: TabPatientInformationPageHook,
  next: TabPatientInformationPageHook
) {
  return (
    prev.sections === next.sections &&
    prev.canViewAttachments === next.canViewAttachments &&
    prev.canUploadAttachments === next.canUploadAttachments &&
    prev.hasContactInformation === next.hasContactInformation &&
    prev.hasAttachmentHeaderActions === next.hasAttachmentHeaderActions &&
    prev.showDeleteSelectedButton === next.showDeleteSelectedButton &&
    prev.uploadActionDisabled === next.uploadActionDisabled &&
    prev.uploadActionDisabledReason === next.uploadActionDisabledReason &&
    prev.deleteSelectedButtonLabel === next.deleteSelectedButtonLabel &&
    prev.uploadButtonLabel === next.uploadButtonLabel &&
    prev.openUploadDialog === next.openUploadDialog &&
    arePatientAttachmentsEqual(prev, next) &&
    areAttachmentsSectionEqual(prev, next)
  );
}

function arePatientAttachmentsEqual(
  prev: TabPatientInformationPageHook,
  next: TabPatientInformationPageHook
) {
  return (
    prev.patientAttachments.attachments ===
      next.patientAttachments.attachments &&
    prev.patientAttachments.isLoading === next.patientAttachments.isLoading &&
    prev.patientAttachments.fetchNextAttachmentsPage ===
      next.patientAttachments.fetchNextAttachmentsPage &&
    prev.patientAttachments.hasNextAttachmentsPage ===
      next.patientAttachments.hasNextAttachmentsPage &&
    prev.patientAttachments.isFetchingNextAttachmentsPage ===
      next.patientAttachments.isFetchingNextAttachmentsPage &&
    prev.patientAttachments.isBulkDeleting ===
      next.patientAttachments.isBulkDeleting &&
    prev.patientAttachments.typeLabels === next.patientAttachments.typeLabels &&
    prev.patientAttachments.formatFileSize ===
      next.patientAttachments.formatFileSize &&
    prev.patientAttachments.requestDelete ===
      next.patientAttachments.requestDelete
  );
}

function areAttachmentsSectionEqual(
  prev: TabPatientInformationPageHook,
  next: TabPatientInformationPageHook
) {
  return (
    prev.attachmentsSection.patientAttachments ===
      next.attachmentsSection.patientAttachments &&
    prev.attachmentsSection.language === next.attachmentsSection.language &&
    prev.attachmentsSection.canView === next.attachmentsSection.canView &&
    prev.attachmentsSection.canUpload === next.attachmentsSection.canUpload &&
    prev.attachmentsSection.canDelete === next.attachmentsSection.canDelete &&
    prev.attachmentsSection.handleAttachmentClick ===
      next.attachmentsSection.handleAttachmentClick &&
    prev.attachmentsSection.isStorageFull ===
      next.attachmentsSection.isStorageFull &&
    prev.attachmentsSection.storageMessage ===
      next.attachmentsSection.storageMessage &&
    prev.attachmentsSection.hasAttachments ===
      next.attachmentsSection.hasAttachments &&
    prev.attachmentsSection.selectedImageAttachmentCount ===
      next.attachmentsSection.selectedImageAttachmentCount &&
    prev.attachmentsSection.hasSelectedImageAttachments ===
      next.attachmentsSection.hasSelectedImageAttachments &&
    prev.attachmentsSection.isAttachmentSelected ===
      next.attachmentsSection.isAttachmentSelected &&
    prev.attachmentsSection.requestBulkDelete ===
      next.attachmentsSection.requestBulkDelete
  );
}

export function isPatientDetailTab(value: string): value is PatientDetailTab {
  return (
    value === 'patient-information' ||
    value === 'teeth-diagram' ||
    value === 'visit-history' ||
    value === 'invoices' ||
    value === 'prescriptions'
  );
}
