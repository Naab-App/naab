import { useState } from 'react';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { LimitCheckResult } from '@/hooks/common/use-subscription-limit';
import type {
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { isPdfFile } from '@/utils/common/pdf-preview';

export type AttachmentsSectionHook = ReturnType<typeof useAttachmentsSection>;

interface UseAttachmentsSectionOptions {
  patientAttachments: PatientAttachmentsHook;
  storageLimit: LimitCheckResult;
}

export function useAttachmentsSection(options: UseAttachmentsSectionOptions) {
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canView = isPermissionsReady && hasPermission(PERMISSIONS.UPLOADS_READ);
  const canUpload = canView && hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const canDelete = canView && hasPermission(PERMISSIONS.UPLOADS_DELETE);

  const [selectedImage, setSelectedImage] = useState<PatientAttachment | null>(
    null
  );
  const [imageDialogOpen, setImageDialogOpen] = useState(false);

  const handleAttachmentClick = (attachment: PatientAttachment) => {
    if (attachment.type === 'image' || attachment.type === 'xray') {
      setSelectedImage(attachment);
      setImageDialogOpen(true);

      return;
    }

    if (isPdfFile(attachment.name, attachment.contentType)) {
      void options.patientAttachments.handlePreviewPdf(attachment);
    }
  };

  const handleDialogClose = (open: boolean) => {
    setImageDialogOpen(open);
    if (!open) {
      setTimeout(() => setSelectedImage(null), 200);
    }
  };

  const isStorageFull = !options.storageLimit.allowed;
  const storageMessage = options.storageLimit.message ?? undefined;
  const hasAttachments = options.patientAttachments.attachments.length > 0;

  return {
    canView,
    canUpload,
    canDelete,
    selectedImage,
    imageDialogOpen,
    handleAttachmentClick,
    handleDialogClose,
    isStorageFull,
    storageMessage,
    hasAttachments
  };
}
