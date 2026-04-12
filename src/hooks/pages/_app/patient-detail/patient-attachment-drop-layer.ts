import { useCallback, useEffect, useRef } from 'react';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useGlobalDropOverlay } from '@/hooks/pages/_app/patient-detail/global-drop-overlay';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { useUploadAttachmentsDialogUi } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';
import {
  getPatientAttachmentDropPayload,
  isPatientAttachmentFile
} from '@/utils/common/patient-attachment-upload';

export type PatientAttachmentDropLayerHook = ReturnType<
  typeof usePatientAttachmentDropLayer
>;

export function usePatientAttachmentDropLayer(patientDetail: PatientDetailHook) {
  const isUploadDialogOpen = patientDetail.isUploadDialogOpen;
  const setIsUploadDialogOpen = patientDetail.setIsUploadDialogOpen;
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canViewAttachments =
    isPermissionsReady && hasPermission(PERMISSIONS.UPLOADS_READ);
  const canUploadAttachments =
    canViewAttachments && hasPermission(PERMISSIONS.UPLOADS_CREATE);

  const uploadAttachmentsDialog = useUploadAttachmentsDialog({
    patientId: patientDetail.patient?.id ?? '',
    isOpen: isUploadDialogOpen,
    setOpen: setIsUploadDialogOpen,
    canUpload: canUploadAttachments
  });
  const uploadAttachmentsDialogUi = useUploadAttachmentsDialogUi({
    uploadAttachmentsDialog
  });
  const storageLimit = useSubscriptionLimit('storage');
  const isStorageFull = !storageLimit.allowed;

  const pendingDropFilesRef = useRef<File[]>([]);
  const pendingDropHasDirectoriesRef = useRef(false);
  const dropOpenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleUploadDialogOpen = useCallback(() => {
    if (dropOpenTimeoutRef.current) {
      clearTimeout(dropOpenTimeoutRef.current);
    }
    dropOpenTimeoutRef.current = setTimeout(() => {
      setIsUploadDialogOpen(true);
      dropOpenTimeoutRef.current = null;
    }, 0);
  }, [setIsUploadDialogOpen]);

  useEffect(() => {
    return () => {
      if (dropOpenTimeoutRef.current) {
        clearTimeout(dropOpenTimeoutRef.current);
      }
    };
  }, []);

  const handleGlobalDrop = useCallback(
    (dataTransfer: DataTransfer | null | undefined) => {
      if (!canUploadAttachments || isStorageFull) return;
      const dropPayload = getPatientAttachmentDropPayload(dataTransfer);
      const hasValidFiles = dropPayload.files.some((file) =>
        isPatientAttachmentFile(file)
      );

      if (!hasValidFiles) {
        uploadAttachmentsDialog.handleFilesSelect(dropPayload.files, {
          hasDirectories: dropPayload.hasDirectories
        });

        return;
      }

      pendingDropFilesRef.current = dropPayload.files;
      pendingDropHasDirectoriesRef.current = dropPayload.hasDirectories;
      scheduleUploadDialogOpen();
    },
    [
      canUploadAttachments,
      isStorageFull,
      scheduleUploadDialogOpen,
      uploadAttachmentsDialog.handleFilesSelect
    ]
  );

  useEffect(() => {
    if (!isUploadDialogOpen || pendingDropFilesRef.current.length === 0) return;
    const files = pendingDropFilesRef.current;
    const hasDirectories = pendingDropHasDirectoriesRef.current;
    pendingDropFilesRef.current = [];
    pendingDropHasDirectoriesRef.current = false;
    uploadAttachmentsDialog.handleFilesSelect(files, {
      hasDirectories
    });
  }, [isUploadDialogOpen, uploadAttachmentsDialog.handleFilesSelect]);

  useEffect(() => {
    if (isUploadDialogOpen || typeof document === 'undefined') return;

    const cleanupId = setTimeout(() => {
      const hasOpenOverlay = Boolean(
        document.querySelector(
          '[data-slot="dialog-overlay"][data-state="open"], [data-slot="drawer-overlay"][data-state="open"], [data-slot="steps-dialog-overlay"][data-state="open"]'
        )
      );

      if (!hasOpenOverlay && document.body.style.pointerEvents === 'none') {
        document.body.style.pointerEvents = '';
      }
    }, 0);

    return () => {
      clearTimeout(cleanupId);
    };
  }, [isUploadDialogOpen]);

  const globalDropOverlay = useGlobalDropOverlay({
    onDrop: handleGlobalDrop,
    isEnabled: canUploadAttachments && !isUploadDialogOpen,
    isStorageFull
  });

  const openUploadDialog = useCallback(() => {
    if (!canUploadAttachments) return;
    setIsUploadDialogOpen(true);
  }, [canUploadAttachments, setIsUploadDialogOpen]);

  return {
    uploadAttachmentsDialogUi,
    globalDropOverlay,
    openUploadDialog,
    canViewAttachments,
    canUploadAttachments,
    isStorageFull,
    storageLimit
  };
}
