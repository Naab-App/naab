import { useEffect, useState } from 'react';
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
  patientId: string | undefined;
}

export function useAttachmentsSection(options: UseAttachmentsSectionOptions) {
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canView = isPermissionsReady && hasPermission(PERMISSIONS.UPLOADS_READ);
  const canUpload = canView && hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const canDelete = canView && hasPermission(PERMISSIONS.UPLOADS_DELETE);

  const [selectedImageAttachmentIds, setSelectedImageAttachmentIds] = useState<
    Set<string>
  >(() => new Set());
  const [selectedImage, setSelectedImage] = useState<PatientAttachment | null>(
    null
  );
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);

  useEffect(() => {
    setSelectedImageAttachmentIds(new Set());
    setBulkDeleteDialogOpen(false);
  }, [options.patientId]);

  useEffect(() => {
    const existingIds = new Set(
      options.patientAttachments.attachments.map((a) => a.id)
    );
    setSelectedImageAttachmentIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (existingIds.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [options.patientAttachments.attachments]);

  const selectedImageAttachmentCount = selectedImageAttachmentIds.size;

  const handleAttachmentClick = (
    attachment: PatientAttachment,
    event: { shiftKey: boolean }
  ) => {
    if (
      event.shiftKey &&
      (attachment.type === 'image' || attachment.type === 'xray')
    ) {
      setSelectedImageAttachmentIds((prev) => {
        const next = new Set(prev);
        if (next.has(attachment.id)) {
          next.delete(attachment.id);
        } else {
          next.add(attachment.id);
        }

        return next;
      });

      return;
    }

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

  const requestBulkDelete = () => {
    if (selectedImageAttachmentCount === 0) return;
    setBulkDeleteDialogOpen(true);
  };

  const cancelBulkDelete = () => {
    setBulkDeleteDialogOpen(false);
  };

  const confirmBulkDelete = () => {
    const existingIds = new Set(
      options.patientAttachments.attachments.map((a) => a.id)
    );
    const ids = [...selectedImageAttachmentIds].filter((id) =>
      existingIds.has(id)
    );
    if (ids.length === 0) {
      setBulkDeleteDialogOpen(false);
      setSelectedImageAttachmentIds(new Set());

      return;
    }
    options.patientAttachments.bulkDeleteAttachments(ids, {
      onSuccess: () => {
        setBulkDeleteDialogOpen(false);
        setSelectedImageAttachmentIds(new Set());
      }
    });
  };

  const isAttachmentSelected = (attachmentId: string) =>
    selectedImageAttachmentIds.has(attachmentId);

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
    hasAttachments,
    selectedImageAttachmentCount,
    hasSelectedImageAttachments: selectedImageAttachmentCount > 0,
    isAttachmentSelected,
    bulkDeleteDialogOpen,
    requestBulkDelete,
    cancelBulkDelete,
    confirmBulkDelete
  };
}
