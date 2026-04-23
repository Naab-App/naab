import { useTranslation } from 'react-i18next';
import { BulkDeleteAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/bulk-delete-attachments-dialog';
import { DeleteAttachmentDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/delete-attachment-dialog';
import { ImagePreviewDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/image-preview-dialog';
import { AttachmentEmptyState } from './attachment-empty-state';
import { AttachmentsList } from './attachments-list';
import type { AttachmentsSectionHook } from '@/hooks/pages/_app/patient-detail/attachments-section';
import type { PatientAttachmentsHook } from '@/hooks/pages/_app/patient-detail/patient-attachments';

interface AttachmentsSectionProps {
  attachmentsSection: AttachmentsSectionHook;
  patientAttachments: PatientAttachmentsHook;
  onUploadClick: () => void;
}

export function AttachmentsSection(props: AttachmentsSectionProps) {
  const { i18n } = useTranslation();
  const {
    canView,
    canUpload,
    canDelete,
    selectedImage,
    imageDialogOpen,
    handleAttachmentClick,
    handleDialogClose,
    isStorageFull,
    storageMessage,
    hasAttachments,
    isAttachmentSelected
  } = props.attachmentsSection;

  if (!canView) {
    return null;
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {hasAttachments ? (
        <AttachmentsList
          attachments={props.patientAttachments.attachments}
          patientAttachments={props.patientAttachments}
          language={i18n.language}
          onAttachmentClick={handleAttachmentClick}
          canDelete={canDelete}
          isAttachmentSelected={isAttachmentSelected}
          onLoadMore={props.patientAttachments.fetchNextAttachmentsPage}
          hasMore={props.patientAttachments.hasNextAttachmentsPage}
          isLoadingMore={props.patientAttachments.isFetchingNextAttachmentsPage}
        />
      ) : (
        <AttachmentEmptyState
          onUploadClick={props.onUploadClick}
          canUpload={canUpload}
          isStorageFull={isStorageFull}
          storageMessage={storageMessage}
        />
      )}
      <ImagePreviewDialog
        attachment={selectedImage}
        open={imageDialogOpen}
        onOpenChange={handleDialogClose}
        patientAttachments={props.patientAttachments}
      />
      <DeleteAttachmentDialog patientAttachments={props.patientAttachments} />
      <BulkDeleteAttachmentsDialog
        attachmentsSection={props.attachmentsSection}
        patientAttachments={props.patientAttachments}
      />
    </div>
  );
}
