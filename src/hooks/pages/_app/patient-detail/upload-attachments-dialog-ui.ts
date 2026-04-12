import {
  type DragEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import type { UploadAttachmentsDialogHook } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { getPatientAttachmentDropPayload } from '@/utils/common/patient-attachment-upload';

const DRAG_LEAVE_TIMEOUT_MS = 200;

interface UseUploadAttachmentsDialogUiOptions {
  uploadAttachmentsDialog: UploadAttachmentsDialogHook;
}

export type UploadAttachmentsDialogUiHook = ReturnType<
  typeof useUploadAttachmentsDialogUi
>;

export function useUploadAttachmentsDialogUi(
  options: UseUploadAttachmentsDialogUiOptions
) {
  const permissions = usePermissions();
  const canUploadByPermission =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const [isDragging, setIsDragging] = useState(false);
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileTriggerRef = useRef<HTMLDivElement>(null);
  const dragTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filePickerFocusCleanupRef = useRef<(() => void) | null>(null);
  const storageLimit = useSubscriptionLimit('storage');
  const isStorageFull = !storageLimit.allowed;

  const {
    isOpen,
    handleOpenChange,
    handleFilesSelect,
    removePendingFile,
    pendingUploads,
    isUploading,
    acceptedFileTypes,
    maxFileSize,
    attachedCount
  } = options.uploadAttachmentsDialog;

  const hasFiles = pendingUploads.length > 0;
  const canUpload = !isStorageFull && canUploadByPermission;
  const isDragActive = isDragging || isGlobalDragging;
  const showGlow = isDragActive && canUpload;

  const resetGlobalDrag = useCallback(() => {
    if (dragTimeoutRef.current) {
      clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = null;
    }
    setIsGlobalDragging(false);
  }, []);

  const clearPendingFilePickerFocusReset = useCallback(() => {
    filePickerFocusCleanupRef.current?.();
    filePickerFocusCleanupRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      clearPendingFilePickerFocusReset();
    };
  }, [clearPendingFilePickerFocusReset]);

  useEffect(() => {
    if (!isOpen) {
      resetGlobalDrag();

      return;
    }

    const onDragOver = (e: globalThis.DragEvent) => {
      e.preventDefault();
      if (!e.dataTransfer?.types?.includes('Files')) return;
      setIsGlobalDragging(true);
      if (dragTimeoutRef.current) clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = setTimeout(() => {
        setIsGlobalDragging(false);
      }, DRAG_LEAVE_TIMEOUT_MS);
    };

    const onDrop = (e: globalThis.DragEvent) => {
      e.preventDefault();
      resetGlobalDrag();
      if (!canUpload) return;
      const dropPayload = getPatientAttachmentDropPayload(e.dataTransfer);
      if (dropPayload.files.length > 0 || dropPayload.hasDirectories) {
        handleFilesSelect(dropPayload.files, {
          hasDirectories: dropPayload.hasDirectories
        });
      }
    };

    const onDragEnd = () => {
      resetGlobalDrag();
    };

    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    window.addEventListener('dragend', onDragEnd);

    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('dragend', onDragEnd);
      if (dragTimeoutRef.current) clearTimeout(dragTimeoutRef.current);
    };
  }, [isOpen, canUpload, handleFilesSelect, resetGlobalDrag]);

  const handleDragOver = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (!canUpload) return;
      setIsDragging(true);
    },
    [canUpload]
  );

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      resetGlobalDrag();
      if (!canUpload) return;
      const dropPayload = getPatientAttachmentDropPayload(e.dataTransfer);
      if (dropPayload.files.length > 0 || dropPayload.hasDirectories) {
        handleFilesSelect(dropPayload.files, {
          hasDirectories: dropPayload.hasDirectories
        });
      }
    },
    [handleFilesSelect, canUpload, resetGlobalDrag]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!canUpload) {
        if (e.target) e.target.value = '';

        return;
      }
      const selectedFiles = e.target.files;
      if (selectedFiles && selectedFiles.length > 0) {
        handleFilesSelect(selectedFiles);
      }
      if (e.target) e.target.value = '';
    },
    [canUpload, handleFilesSelect]
  );

  const triggerFileInput = useCallback(() => {
    if (!canUpload) return;
    const input = fileInputRef.current;
    if (!input) return;

    clearPendingFilePickerFocusReset();

    const handleWindowFocus = () => {
      clearPendingFilePickerFocusReset();
      window.setTimeout(() => {
        fileTriggerRef.current?.blur();
      }, 0);
    };

    window.addEventListener('focus', handleWindowFocus);
    filePickerFocusCleanupRef.current = () => {
      window.removeEventListener('focus', handleWindowFocus);
    };

    input.click();
  }, [canUpload, clearPendingFilePickerFocusReset]);

  return {
    isOpen,
    handleOpenChange,
    removePendingFile,
    pendingUploads,
    isUploading,
    acceptedFileTypes,
    maxFileSize,
    attachedCount,
    canUploadByPermission,
    isStorageFull,
    hasFiles,
    canUpload,
    isDragActive,
    showGlow,
    fileInputRef,
    fileTriggerRef,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleFileInputChange,
    triggerFileInput
  };
}
