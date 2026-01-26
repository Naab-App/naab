import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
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
  const {
    isDeleteDialogOpen,
    pendingDeleteName,
    isDeleting,
    cancelDelete,
    confirmDelete
  } = props.patientAttachments;
  const displayName = truncateFilename(pendingDeleteName);
  const handleOpenChange = (open: boolean) => {
    if (!open && !isDeleting) {
      cancelDelete();
    }
  };
  return (
    <DialogWrapper
      open={isDeleteDialogOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.attachments.deleteDialog.title' as never)}
      description={t(
        'patientDetail.attachments.deleteDialog.description' as never,
        { name: displayName }
      )}
      icon={TrashIcon}
      isLoading={isDeleting}
      showCloseButton={!isDeleting}
      cancelLabel={t(
        'patientDetail.attachments.deleteDialog.cancelButton' as never
      )}
      confirmLabel={t(
        'patientDetail.attachments.deleteDialog.confirmButton' as never
      )}
      confirmVariant="destructive"
      onConfirm={confirmDelete}
    />
  );
}
