import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import type { PatientAttachmentsHook } from '@/hooks/pages/_app/patient-detail/patient-attachments';

const MAX_FILENAME_LENGTH = 30;

function truncateFilename(name: string | null): string {
  if (!name) return '';
  if (name.length <= MAX_FILENAME_LENGTH) return name;
  const extension = name.includes('.') ? name.slice(name.lastIndexOf('.')) : '';
  const nameWithoutExt = name.slice(0, name.length - extension.length);
  const availableLength = MAX_FILENAME_LENGTH - extension.length - 3;

  return `${nameWithoutExt.slice(0, availableLength)}...${extension}`;
}

interface DeleteAttachmentDialogProps {
  patientAttachments: PatientAttachmentsHook;
}

export function DeleteAttachmentDialog(props: DeleteAttachmentDialogProps) {
  const { t } = useTranslation();
  const displayName = truncateFilename(
    props.patientAttachments.pendingDeleteName
  );
  const handleOpenChange = (open: boolean) => {
    if (!open && !props.patientAttachments.isDeleting) {
      props.patientAttachments.cancelDelete();
    }
  };

  return (
    <DeleteConfirmationDialog
      open={props.patientAttachments.isDeleteDialogOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.attachments.deleteDialog.title')}
      description={t('patientDetail.attachments.deleteDialog.description', {
        name: displayName
      })}
      isLoading={props.patientAttachments.isDeleting}
      showCloseButton={!props.patientAttachments.isDeleting}
      cancelLabel={t('patientDetail.attachments.deleteDialog.cancelButton')}
      confirmLabel={t('patientDetail.attachments.deleteDialog.confirmButton')}
      onConfirm={props.patientAttachments.confirmDelete}
    />
  );
}
