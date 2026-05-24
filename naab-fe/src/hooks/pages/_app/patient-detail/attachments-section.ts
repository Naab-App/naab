import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import {
  isImageAttachmentType,
  type PatientAttachment,
  type PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { isPdfFile } from '@/utils/common/pdf-preview';

export type AttachmentsSectionHook = ReturnType<typeof useAttachmentsSection>;

const IMAGE_DIALOG_CLOSE_DELAY_MS = 200;

interface AttachmentsSectionPropsHook {
  patientAttachments: PatientAttachmentsHook;
  patientId: string | undefined;
  isStorageFull?: boolean;
  storageMessage?: string;
}

function buildAttachmentIdSet(attachments: PatientAttachment[]): Set<string> {
  return new Set(attachments.map((attachment) => attachment.id));
}

function pruneSelectedAttachmentIds(
  selectedIds: Set<string>,
  existingIds: Set<string>
): Set<string> {
  let changed = false;
  const next = new Set<string>();
  for (const id of selectedIds) {
    if (existingIds.has(id)) {
      next.add(id);
    } else {
      changed = true;
    }
  }

  return changed ? next : selectedIds;
}

function toggleSelectedAttachmentId(
  selectedIds: Set<string>,
  attachmentId: string
): Set<string> {
  const next = new Set(selectedIds);
  if (next.has(attachmentId)) {
    next.delete(attachmentId);
  } else {
    next.add(attachmentId);
  }

  return next;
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
  const isStorageFull = props.isStorageFull ?? false;
  const storageMessage = props.storageMessage;

  const [selectedImageAttachmentIds, setSelectedImageAttachmentIds] = useState<
    Set<string>
  >(() => new Set());
  const [selectedImage, setSelectedImage] = useState<PatientAttachment | null>(
    null
  );
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const clearSelectedImageTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  const attachmentIds = useMemo(
    () => buildAttachmentIdSet(attachments),
    [attachments]
  );
  const selectedImageAttachmentCount = selectedImageAttachmentIds.size;
  const hasAttachments = attachments.length > 0;
  const hasSelectedImageAttachments = selectedImageAttachmentCount > 0;

  useEffect(() => {
    setSelectedImageAttachmentIds(new Set());
    setBulkDeleteDialogOpen(false);
  }, [props.patientId]);

  useEffect(() => {
    setSelectedImageAttachmentIds((prev) =>
      pruneSelectedAttachmentIds(prev, attachmentIds)
    );
  }, [attachmentIds]);

  useEffect(() => {
    return () => {
      if (clearSelectedImageTimeoutRef.current) {
        clearTimeout(clearSelectedImageTimeoutRef.current);
      }
    };
  }, []);

  const handleAttachmentClick = useCallback(
    (attachment: PatientAttachment, event: { shiftKey: boolean }) => {
      const isImage = isImageAttachmentType(attachment.type);

      if (event.shiftKey && isImage) {
        setSelectedImageAttachmentIds((prev) =>
          toggleSelectedAttachmentId(prev, attachment.id)
        );

        return;
      }

      if (isImage) {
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
    if (clearSelectedImageTimeoutRef.current) {
      clearTimeout(clearSelectedImageTimeoutRef.current);
      clearSelectedImageTimeoutRef.current = null;
    }
    if (!open) {
      clearSelectedImageTimeoutRef.current = setTimeout(() => {
        setSelectedImage(null);
        clearSelectedImageTimeoutRef.current = null;
      }, IMAGE_DIALOG_CLOSE_DELAY_MS);
    }
  }, []);

  const requestBulkDelete = useCallback(() => {
    if (selectedImageAttachmentCount === 0) return;
    setBulkDeleteDialogOpen(true);
  }, [selectedImageAttachmentCount]);

  const cancelBulkDelete = useCallback(() => {
    setBulkDeleteDialogOpen(false);
  }, []);

  const clearSelectedImageAttachments = useCallback(() => {
    setSelectedImageAttachmentIds(new Set());
  }, []);

  const confirmBulkDelete = useCallback(() => {
    const ids = [...selectedImageAttachmentIds].filter((id) =>
      attachmentIds.has(id)
    );
    if (ids.length === 0) {
      setBulkDeleteDialogOpen(false);
      clearSelectedImageAttachments();

      return;
    }
    bulkDeleteAttachments(ids, {
      onSuccess: () => {
        setBulkDeleteDialogOpen(false);
        clearSelectedImageAttachments();
      }
    });
  }, [
    attachmentIds,
    bulkDeleteAttachments,
    clearSelectedImageAttachments,
    selectedImageAttachmentIds
  ]);

  const isAttachmentSelected = useCallback(
    (attachmentId: string) => selectedImageAttachmentIds.has(attachmentId),
    [selectedImageAttachmentIds]
  );

  return useMemo(
    () => ({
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
      hasSelectedImageAttachments,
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
      hasSelectedImageAttachments,
      imageDialogOpen,
      isAttachmentSelected,
      isStorageFull,
      requestBulkDelete,
      selectedImage,
      selectedImageAttachmentCount,
      storageMessage
    ]
  );
}
