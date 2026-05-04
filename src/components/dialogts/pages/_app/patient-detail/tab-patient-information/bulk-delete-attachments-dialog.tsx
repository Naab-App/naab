import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import type { AttachmentsSectionHook } from '@/hooks/pages/_app/patient-detail/attachments-section';
import type { PatientAttachmentsHook } from '@/hooks/pages/_app/patient-detail/patient-attachments';

interface BulkDeleteAttachmentsDialogProps {
  attachmentsSection: AttachmentsSectionHook;
  patientAttachments: PatientAttachmentsHook;
}

export function BulkDeleteAttachmentsDialog(
  props: BulkDeleteAttachmentsDialogProps
) {
  const { t } = useTranslation();
  const count = props.attachmentsSection.selectedImageAttachmentCount;
  const handleOpenChange = (open: boolean) => {
    if (!open && !props.patientAttachments.isBulkDeleting) {
      props.attachmentsSection.cancelBulkDelete();
    }
  };

  return (
    <DeleteConfirmationDialog
      open={props.attachmentsSection.bulkDeleteDialogOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.attachments.bulkDeleteDialog.title')}
      description={t('patientDetail.attachments.bulkDeleteDialog.description', {
        count
      })}
      isLoading={props.patientAttachments.isBulkDeleting}
      showCloseButton={!props.patientAttachments.isBulkDeleting}
      cancelLabel={t('patientDetail.attachments.bulkDeleteDialog.cancelButton')}
      confirmLabel={t(
        'patientDetail.attachments.bulkDeleteDialog.confirmButton'
      )}
      onConfirm={props.attachmentsSection.confirmBulkDelete}
    />
  );
}
