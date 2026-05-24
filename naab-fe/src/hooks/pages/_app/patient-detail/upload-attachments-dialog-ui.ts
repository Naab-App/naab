import {
  type DragEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';
import type { UploadAttachmentsDialogHook } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { getPatientAttachmentDropPayload } from '@/utils/common/patient-attachment-upload';

const DRAG_LEAVE_TIMEOUT_MS = 200;

interface UploadAttachmentsDialogUiPropsHook {
  uploadAttachmentsDialog: UploadAttachmentsDialogHook;
}

export type UploadAttachmentsDialogUiHook = ReturnType<
  typeof useUploadAttachmentsDialogUi
>;

export function useUploadAttachmentsDialogUi(
  props: UploadAttachmentsDialogUiPropsHook
) {
  const dialog = props.uploadAttachmentsDialog;
  const [isDragging, setIsDragging] = useState(false);
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileTriggerRef = useRef<HTMLDivElement>(null);
  const dragTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filePickerFocusCleanupRef = useRef<(() => void) | null>(null);
  const isStorageFull = false;

  const hasFiles = dialog.pendingUploads.length > 0;
  const canUploadByPermission = dialog.canUpload;
  const canUpload = !isStorageFull && canUploadByPermission;
  const isDragActive = isDragging || isGlobalDragging;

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

  const applyDropPayload = useCallback(
    (dataTransfer: DataTransfer | null) => {
      if (!canUpload) return;
      const dropPayload = getPatientAttachmentDropPayload(dataTransfer);
      if (dropPayload.files.length > 0 || dropPayload.hasDirectories) {
        dialog.handleFilesSelect(dropPayload.files, {
          hasDirectories: dropPayload.hasDirectories
        });
      }
    },
    [canUpload, dialog.handleFilesSelect]
  );

  useEffect(() => {
    return () => {
      clearPendingFilePickerFocusReset();
    };
  }, [clearPendingFilePickerFocusReset]);

  useEffect(() => {
    if (!dialog.isOpen) {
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
      applyDropPayload(e.dataTransfer);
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
  }, [applyDropPayload, dialog.isOpen, resetGlobalDrag]);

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
      applyDropPayload(e.dataTransfer);
    },
    [applyDropPayload, resetGlobalDrag]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!canUpload) {
        if (e.target) e.target.value = '';

        return;
      }
      const selectedFiles = e.target.files;
      if (selectedFiles && selectedFiles.length > 0) {
        dialog.handleFilesSelect(selectedFiles);
      }
      if (e.target) e.target.value = '';
    },
    [canUpload, dialog.handleFilesSelect]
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
    isOpen: dialog.isOpen,
    handleOpenChange: dialog.handleOpenChange,
    removePendingFile: dialog.removePendingFile,
    pendingUploads: dialog.pendingUploads,
    isUploading: dialog.isUploading,
    acceptedFileTypes: dialog.acceptedFileTypes,
    maxFileSize: dialog.maxFileSize,
    attachedCount: dialog.attachedCount,
    canUploadByPermission,
    isStorageFull,
    hasFiles,
    canUpload,
    isDragActive,
    fileInputRef,
    fileTriggerRef,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleFileInputChange,
    triggerFileInput
  };
}
