import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useGlobalDropOverlay } from '@/hooks/pages/_app/patient-detail/global-drop-overlay';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { useUploadAttachmentsDialogUi } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';
import {
  getClipboardImageFiles,
  getPastedImageFileName
} from '@/utils/common/patient-attachment-clipboard';
import {
  getPatientAttachmentDropPayload,
  isPatientAttachmentFile
} from '@/utils/common/patient-attachment-upload';
import { releaseOrphanedBodyPointerEvents } from '@/utils/common/release-orphaned-body-pointer-events';

export type PatientAttachmentDropLayerHook = ReturnType<
  typeof usePatientAttachmentDropLayer
>;

export function usePatientAttachmentDropLayer(
  patientDetail: PatientDetailHook
) {
  const { t } = useTranslation();
  const patientId = patientDetail.patientId;
  const isUploadDialogOpen = patientDetail.isUploadDialogOpen;
  const setIsUploadDialogOpen = patientDetail.setIsUploadDialogOpen;
  const permissions = usePermissions();
  const canViewAttachments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENT_ATTACHMENTS_READ);
  const canUploadAttachments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENT_ATTACHMENTS_CREATE);

  const uploadAttachmentsDialog = useUploadAttachmentsDialog({
    patientId,
    isOpen: isUploadDialogOpen,
    setOpen: setIsUploadDialogOpen,
    canUpload: canUploadAttachments
  });
  const uploadAttachmentsDialogUi = useUploadAttachmentsDialogUi({
    uploadAttachmentsDialog
  });
  const isStorageFull = false;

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
      const hasAllowedFiles = dropPayload.files.some((file) =>
        isPatientAttachmentFile(file)
      );

      if (!hasAllowedFiles) {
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

  const handlePaste = useCallback(
    (event: ClipboardEvent) => {
      if (!patientId || !canUploadAttachments || isStorageFull) return;

      const imageFiles = getClipboardImageFiles(event.clipboardData);
      if (imageFiles.length === 0) return;

      event.preventDefault();
      event.stopPropagation();

      void uploadAttachmentsDialog.handleFilesDirectUpload(imageFiles, {
        loadingMessage: t('fileUpload.uploadingImage'),
        successMessage: t('fileUpload.imageUploaded'),
        errorMessage: t('fileUpload.imageUploadFailed'),
        getFileName: getPastedImageFileName
      });
    },
    [
      canUploadAttachments,
      isStorageFull,
      patientId,
      t,
      uploadAttachmentsDialog.handleFilesDirectUpload
    ]
  );

  useEffect(() => {
    if (
      !patientId ||
      !canUploadAttachments ||
      isStorageFull ||
      typeof window === 'undefined'
    ) {
      return;
    }

    window.addEventListener('paste', handlePaste);

    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [canUploadAttachments, handlePaste, isStorageFull, patientId]);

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

    const cleanupId = setTimeout(releaseOrphanedBodyPointerEvents, 0);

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

  return useMemo(
    () => ({
      uploadAttachmentsDialogUi,
      globalDropOverlay,
      openUploadDialog,
      canViewAttachments,
      canUploadAttachments,
      isStorageFull
    }),
    [
      canUploadAttachments,
      canViewAttachments,
      globalDropOverlay,
      isStorageFull,
      openUploadDialog,
      uploadAttachmentsDialogUi
    ]
  );
}
