import { useCallback, useEffect, useMemo, useState } from 'react';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import type {
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { isPdfFile } from '@/utils/common/pdf-preview';

export type AttachmentsSectionHook = ReturnType<typeof useAttachmentsSection>;

interface AttachmentsSectionPropsHook {
  patientAttachments: PatientAttachmentsHook;
  patientId: string | undefined;
  isStorageFull: boolean;
  storageMessage?: string;
}

export function useAttachmentsSection(props: AttachmentsSectionPropsHook) {
  const permissions = usePermissions();
  const canView =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENT_ATTACHMENTS_READ);
  const canUpload =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENT_ATTACHMENTS_CREATE);
  const canDelete =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENT_ATTACHMENTS_DELETE);
  const attachments = props.patientAttachments.attachments;
  const bulkDeleteAttachments = props.patientAttachments.bulkDeleteAttachments;
  const handlePreviewPdf = props.patientAttachments.handlePreviewPdf;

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
  }, [props.patientId]);

  useEffect(() => {
    const existingIds = new Set(attachments.map((a) => a.id));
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
  }, [attachments]);

  const selectedImageAttachmentCount = selectedImageAttachmentIds.size;

  const handleAttachmentClick = useCallback(
    (attachment: PatientAttachment, event: { shiftKey: boolean }) => {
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
        void handlePreviewPdf(attachment);
      }
    },
    [handlePreviewPdf]
  );

  const handleDialogClose = useCallback((open: boolean) => {
    setImageDialogOpen(open);
    if (!open) {
      setTimeout(() => setSelectedImage(null), 200);
    }
  }, []);

  const requestBulkDelete = useCallback(() => {
    if (selectedImageAttachmentCount === 0) return;
    setBulkDeleteDialogOpen(true);
  }, [selectedImageAttachmentCount]);

  const cancelBulkDelete = useCallback(() => {
    setBulkDeleteDialogOpen(false);
  }, []);

  const confirmBulkDelete = useCallback(() => {
    const existingIds = new Set(attachments.map((a) => a.id));
    const ids = [...selectedImageAttachmentIds].filter((id) =>
      existingIds.has(id)
    );
    if (ids.length === 0) {
      setBulkDeleteDialogOpen(false);
      setSelectedImageAttachmentIds(new Set());

      return;
    }
    bulkDeleteAttachments(ids, {
      onSuccess: () => {
        setBulkDeleteDialogOpen(false);
        setSelectedImageAttachmentIds(new Set());
      }
    });
  }, [attachments, bulkDeleteAttachments, selectedImageAttachmentIds]);

  const isAttachmentSelected = useCallback(
    (attachmentId: string) => selectedImageAttachmentIds.has(attachmentId),
    [selectedImageAttachmentIds]
  );

  const hasAttachments = attachments.length > 0;

  return useMemo(
    () => ({
      canView,
      canUpload,
      canDelete,
      selectedImage,
      imageDialogOpen,
      handleAttachmentClick,
      handleDialogClose,
      isStorageFull: props.isStorageFull,
      storageMessage: props.storageMessage,
      hasAttachments,
      selectedImageAttachmentCount,
      hasSelectedImageAttachments: selectedImageAttachmentCount > 0,
      isAttachmentSelected,
      bulkDeleteDialogOpen,
      requestBulkDelete,
      cancelBulkDelete,
      confirmBulkDelete
    }),
    [
      bulkDeleteDialogOpen,
      canDelete,
      canUpload,
      canView,
      cancelBulkDelete,
      confirmBulkDelete,
      handleAttachmentClick,
      handleDialogClose,
      hasAttachments,
      imageDialogOpen,
      isAttachmentSelected,
      props.isStorageFull,
      props.storageMessage,
      requestBulkDelete,
      selectedImage,
      selectedImageAttachmentCount
    ]
  );
}
