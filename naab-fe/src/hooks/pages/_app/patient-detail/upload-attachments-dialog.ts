import { useCallback, useEffect, useState } from 'react';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { PATIENT_ATTACHMENT_ACCEPTED_FILE_TYPES } from '@/utils/common/patient-attachment-upload';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  partitionSelectedFiles,
  toastPartitionErrors
} from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/partition-selected-files';
import type {
  DirectUploadOptions,
  FileSelectionOptions,
  PendingUpload,
  UploadAttachmentsDialogOptions
} from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/types';
import {
  resetPendingUploadsOnClose,
  useUploadFileToStorage
} from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/use-upload-file-to-storage';
import {
  resolveMaxFileSize,
  validatePatientAttachmentFile
} from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/validate-file';

export type {
  DirectUploadOptions,
  FileSelectionOptions,
  PendingUpload,
  UploadAttachmentsDialogOptions
} from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/types';

export type UploadAttachmentsDialogHook = ReturnType<
  typeof useUploadAttachmentsDialog
>;

export function useUploadAttachmentsDialog(
  options: UploadAttachmentsDialogOptions
) {
  const { t } = useTranslation();
  const generateUploadUrlMutation =
    patientAttachmentsHooks.useGeneratePatientAttachmentUploadUrl();
  const createAttachmentMutation =
    patientAttachmentsHooks.useCreatePatientAttachment();
  const deleteAttachmentMutation =
    patientAttachmentsHooks.useDeletePatientAttachment({
      onError: () => {
        toast.error(t('patientDetail.attachments.deleteFailed'));
      }
    });
  const canUploadPermission = options.canUpload ?? true;

  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [activeUploadCount, setActiveUploadCount] = useState(0);

  useEffect(() => {
    if (options.isOpen) return;
    resetPendingUploadsOnClose(setActiveUploadCount, setPendingUploads);
  }, [options.isOpen]);

  const uploadConfigQuery = uploadsHooks.useUploadConfig();
  const maxFileSize = resolveMaxFileSize(uploadConfigQuery.data?.maxFileSize);
  const acceptedFileTypes = PATIENT_ATTACHMENT_ACCEPTED_FILE_TYPES;
  const isUploading = activeUploadCount > 0;

  const validateFile = useCallback(
    (file: File) => validatePatientAttachmentFile(file, maxFileSize, t),
    [maxFileSize, t]
  );

  const uploadFileToStorage = useUploadFileToStorage({
    patientId: options.patientId,
    setPendingUploads,
    generateUploadUrl: generateUploadUrlMutation.mutateAsync,
    createAttachment: createAttachmentMutation.mutateAsync
  });

  const handleFilesSelect = useCallback(
    async (
      files: FileList | File[],
      selectionOptions?: FileSelectionOptions
    ) => {
      if (!canUploadPermission) {
        toast.error(t('errors.permissionDenied'));

        return;
      }

      const { validFiles, errorMessages } = partitionSelectedFiles({
        files,
        hasDirectories: selectionOptions?.hasDirectories ?? false,
        validateFile,
        t
      });
      toastPartitionErrors(errorMessages);

      if (validFiles.length === 0) return;

      setActiveUploadCount((previous) => previous + validFiles.length);

      try {
        const results = await Promise.all(
          validFiles.map((file) => uploadFileToStorage(file))
        );

        if (results.some((result) => !result)) {
          toast.error(t('patientDetail.uploadAttachmentsDialog.attachFailed'));
        }
      } finally {
        setActiveUploadCount((previous) =>
          Math.max(0, previous - validFiles.length)
        );
      }
    },
    [canUploadPermission, t, uploadFileToStorage, validateFile]
  );

  const handleFilesDirectUpload = useCallback(
    async (files: FileList | File[], directOptions?: DirectUploadOptions) => {
      if (!canUploadPermission) {
        toast.error(t('errors.permissionDenied'));

        return;
      }

      const { validFiles, errorMessages } = partitionSelectedFiles({
        files,
        hasDirectories: directOptions?.hasDirectories ?? false,
        validateFile,
        t
      });
      toastPartitionErrors(errorMessages);

      if (validFiles.length === 0) return;

      const toastId = toast.loading(
        directOptions?.loadingMessage ?? t('fileUpload.uploading'),
        {
          duration: Number.POSITIVE_INFINITY
        }
      );

      const results = await Promise.allSettled(
        validFiles.map((file, index) =>
          uploadFileToStorage(file, {
            trackPending: false,
            fileName: directOptions?.getFileName?.(file, index) ?? file.name
          })
        )
      );
      const hasFailedUpload = results.some(
        (result) => result.status === 'rejected'
      );

      if (hasFailedUpload) {
        toast.error(
          directOptions?.errorMessage ??
            t('patientDetail.uploadAttachmentsDialog.attachFailed'),
          {
            id: toastId,
            duration: 4000
          }
        );

        return;
      }

      toast.success(
        directOptions?.successMessage ?? t('fileUpload.completed'),
        {
          id: toastId,
          duration: 4000
        }
      );
    },
    [canUploadPermission, t, uploadFileToStorage, validateFile]
  );

  const removePendingFile = useCallback(
    (id: string) => {
      let fileToRemove: PendingUpload | undefined;
      setPendingUploads((previous) => {
        fileToRemove = previous.find((upload) => upload.id === id);
        if (!fileToRemove) return previous;
        if (fileToRemove.blobUrl) {
          URL.revokeObjectURL(fileToRemove.blobUrl);
        }

        return previous.filter((upload) => upload.id !== id);
      });
      if (fileToRemove?.attachmentId) {
        deleteAttachmentMutation.mutate(fileToRemove.attachmentId);
      }
    },
    [deleteAttachmentMutation]
  );

  const handleCancel = useCallback(() => {
    if (isUploading) return;
    options.setOpen(false);
  }, [isUploading, options.setOpen]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        options.setOpen(true);
      } else {
        handleCancel();
      }
    },
    [handleCancel, options.setOpen]
  );

  const attachedCount = pendingUploads.filter(
    (upload) => upload.status === 'attached'
  ).length;

  return {
    isOpen: options.isOpen,
    handleOpenChange,
    handleCancel,
    handleFilesSelect,
    handleFilesDirectUpload,
    removePendingFile,
    validateFile,
    pendingUploads,
    isUploading,
    acceptedFileTypes,
    maxFileSize,
    attachedCount
  };
}
