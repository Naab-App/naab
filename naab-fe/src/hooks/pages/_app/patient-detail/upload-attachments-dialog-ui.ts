import {
  type DragEvent,
  useCallback,
  useRef,
  useState
} from 'react';
import { usePermissions } from '@/hooks/common/permissions';
import type { UploadAttachmentsDialogHook } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { useFilePickerFocusReset } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui/use-file-picker-focus-reset';
import { useGlobalAttachmentDrag } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui/use-global-attachment-drag';
import { getPatientAttachmentDropPayload } from '@/utils/common/patient-attachment-upload';

interface UploadAttachmentsDialogUiPropsHook {
  uploadAttachmentsDialog: UploadAttachmentsDialogHook;
  isStorageFull?: boolean;
}

export type UploadAttachmentsDialogUiHook = ReturnType<
  typeof useUploadAttachmentsDialogUi
>;

export function useUploadAttachmentsDialogUi(
  props: UploadAttachmentsDialogUiPropsHook
) {
  const { isPermissionsReady } = usePermissions();
  const canUploadByPermission = isPermissionsReady;
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileTriggerRef = useRef<HTMLDivElement>(null);
  const isStorageFull = props.isStorageFull ?? false;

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
  } = props.uploadAttachmentsDialog;

  const hasFiles = pendingUploads.length > 0;
  const canUpload = !isStorageFull && canUploadByPermission;
  const { isGlobalDragging, resetGlobalDrag } = useGlobalAttachmentDrag({
    isOpen,
    canUpload,
    onFilesDrop: handleFilesSelect
  });
  const isDragActive = isDragging || isGlobalDragging;
  const showGlow = isDragActive && canUpload;
  const { triggerFileInput: openFilePicker } = useFilePickerFocusReset();

  const handleDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (!canUpload) return;
      setIsDragging(true);
    },
    [canUpload]
  );

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);
      resetGlobalDrag();
      if (!canUpload) return;
      const dropPayload = getPatientAttachmentDropPayload(event.dataTransfer);
      if (dropPayload.files.length > 0 || dropPayload.hasDirectories) {
        handleFilesSelect(dropPayload.files, {
          hasDirectories: dropPayload.hasDirectories
        });
      }
    },
    [canUpload, handleFilesSelect, resetGlobalDrag]
  );

  const handleFileInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!canUpload) {
        if (event.target) event.target.value = '';

        return;
      }
      const selectedFiles = event.target.files;
      if (selectedFiles && selectedFiles.length > 0) {
        handleFilesSelect(selectedFiles);
      }
      if (event.target) event.target.value = '';
    },
    [canUpload, handleFilesSelect]
  );

  const triggerFileInput = useCallback(() => {
    openFilePicker({
      canUpload,
      fileInputRef,
      fileTriggerRef
    });
  }, [canUpload, openFilePicker]);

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
