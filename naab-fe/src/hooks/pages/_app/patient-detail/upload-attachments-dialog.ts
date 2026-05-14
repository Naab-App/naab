import { useCallback, useEffect, useState } from 'react';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { uploadFileToS3PresignedUrl } from '@/lib/convex/storage';
import { getAppErrorMessageMetadata } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { formatBytesAsMbLabel } from '@/utils/common/format-file-size';
import {
  type LocalizedMessage,
  resolveLocalizedMessage
} from '@/utils/common/localized-message';
import {
  PATIENT_ATTACHMENT_ACCEPTED_FILE_TYPES,
  isPatientAttachmentFile
} from '@/utils/common/patient-attachment-upload';

const FALLBACK_MAX_FILE_SIZE = 10 * 1024 * 1024;

function getContentType(file: File): string {
  return file.type || 'application/octet-stream';
}

export type PendingUploadStatus = 'uploading' | 'attached' | 'error';

export interface PendingUpload {
  id: string;
  file: File;
  progress: number;
  status: PendingUploadStatus;
  error?: LocalizedMessage;
  contentType: string;
  blobUrl: string;
  attachmentId?: string;
}

export type UploadAttachmentsDialogHook = ReturnType<
  typeof useUploadAttachmentsDialog
>;

interface UploadAttachmentsDialogOptions {
  patientId: string;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  canUpload?: boolean;
}

interface FileSelectionOptions {
  hasDirectories?: boolean;
}

interface UploadFileToStorageOptions {
  trackPending?: boolean;
  fileName?: string;
}

interface DirectUploadOptions extends FileSelectionOptions {
  loadingMessage?: string;
  successMessage?: string;
  errorMessage?: string;
  getFileName?: (file: File, index: number) => string;
}

export function useUploadAttachmentsDialog(
  options: UploadAttachmentsDialogOptions
) {
  const { t } = useTranslation();
  const generateUploadUrlMutation =
    patientAttachmentsHooks.useGeneratePatientAttachmentUploadUrl();
  const createAttachmentMutation =
    patientAttachmentsHooks.useCreatePatientAttachment();
  const generateUploadUrl = generateUploadUrlMutation.mutateAsync;
  const createAttachment = createAttachmentMutation.mutateAsync;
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
    setActiveUploadCount(0);
    setPendingUploads((prev) => {
      prev.forEach((f) => {
        if (f.status === 'attached') return;
        if (f.blobUrl) URL.revokeObjectURL(f.blobUrl);
      });

      return [];
    });
  }, [options.isOpen]);

  const uploadConfigQuery = uploadsHooks.useUploadConfig();
  const maxFileSize =
    uploadConfigQuery.data?.maxFileSize ?? FALLBACK_MAX_FILE_SIZE;
  const acceptedFileTypes = PATIENT_ATTACHMENT_ACCEPTED_FILE_TYPES;
  const isUploading = activeUploadCount > 0;

  const validateFile = useCallback(
    (file: File): { message: LocalizedMessage; code: string } | null => {
      if (!isPatientAttachmentFile(file)) {
        return {
          message: {
            key: 'patientDetail.uploadAttachmentsDialog.invalidFileType',
            fallback: t('patientDetail.uploadAttachmentsDialog.invalidFileType')
          },
          code: 'INVALID_FILE_TYPE'
        };
      }

      const maxSizeLabel = formatBytesAsMbLabel(maxFileSize);

      if (file.size > maxFileSize) {
        return {
          message: {
            key: 'patientDetail.uploadAttachmentsDialog.fileTooLarge',
            values: {
              size: maxSizeLabel
            },
            fallback: t('patientDetail.uploadAttachmentsDialog.fileTooLarge', {
              size: maxSizeLabel
            })
          },
          code: 'FILE_TOO_LARGE'
        };
      }

      return null;
    },
    [maxFileSize, t]
  );

  const uploadFileToStorage = useCallback(
    async (
      file: File,
      uploadOptions?: UploadFileToStorageOptions
    ): Promise<boolean> => {
      const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const contentType = getContentType(file);
      const trackPending = uploadOptions?.trackPending ?? true;
      const blobUrl = trackPending ? URL.createObjectURL(file) : '';

      if (trackPending) {
        setPendingUploads((prev) => [
          ...prev,
          {
            id: fileId,
            file,
            progress: 0,
            status: 'uploading',
            contentType,
            blobUrl
          }
        ]);
      }

      try {
        if (trackPending) {
          setPendingUploads((prev) =>
            prev.map((f) => (f.id === fileId ? { ...f, progress: 10 } : f))
          );
        }

        const { uploadUrl, storageId } = await generateUploadUrl({
          patientId: options.patientId,
          contentType
        });

        if (trackPending) {
          setPendingUploads((prev) =>
            prev.map((f) => (f.id === fileId ? { ...f, progress: 30 } : f))
          );
        }

        await uploadFileToS3PresignedUrl(uploadUrl, file, contentType);

        if (trackPending) {
          setPendingUploads((prev) =>
            prev.map((f) => (f.id === fileId ? { ...f, progress: 80 } : f))
          );
        }

        const createdAttachment = await createAttachment({
          patientId: options.patientId,
          storageId,
          fileName: uploadOptions?.fileName ?? file.name,
          optimistic: {
            contentType,
            size: file.size,
            url: blobUrl || null
          }
        });

        if (trackPending) {
          setPendingUploads((prev) =>
            prev.map((f) =>
              f.id === fileId
                ? {
                    ...f,
                    progress: 100,
                    status: 'attached',
                    attachmentId: createdAttachment.id
                  }
                : f
            )
          );
        }

        return true;
      } catch (error) {
        if (!trackPending) {
          throw error;
        }

        const errorMessage = getAppErrorMessageMetadata(error);

        setPendingUploads((prev) =>
          prev.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  status: 'error',
                  error: {
                    key: errorMessage.i18nKey,
                    values: errorMessage.i18nValues,
                    fallback: errorMessage.message
                  }
                }
              : f
          )
        );

        return false;
      }
    },
    [createAttachment, generateUploadUrl, options.patientId]
  );

  const handleFilesSelect = useCallback(
    async (
      files: FileList | File[],
      selectionOptions?: FileSelectionOptions
    ) => {
      if (!canUploadPermission) {
        toast.error(t('errors.permissionDenied'));

        return;
      }
      const fileArray = Array.from(files);
      const validFiles: File[] = [];
      const errorMessages = new Set<string>();
      const hasDirectories = selectionOptions?.hasDirectories ?? false;

      if (hasDirectories) {
        errorMessages.add(
          t('patientDetail.uploadAttachmentsDialog.folderNotSupported')
        );
      }

      for (const file of fileArray) {
        const validationError = validateFile(file);
        if (validationError) {
          if (hasDirectories && validationError.code === 'INVALID_FILE_TYPE') {
            continue;
          }
          errorMessages.add(
            resolveLocalizedMessage(t, validationError.message)
          );
        } else {
          validFiles.push(file);
        }
      }

      errorMessages.forEach((message) => {
        toast.error(message);
      });

      if (validFiles.length === 0) return;

      setActiveUploadCount((prev) => prev + validFiles.length);

      try {
        const results = await Promise.all(
          validFiles.map((file) => uploadFileToStorage(file))
        );

        if (results.some((result) => !result)) {
          toast.error(t('patientDetail.uploadAttachmentsDialog.attachFailed'));
        }
      } finally {
        setActiveUploadCount((prev) => Math.max(0, prev - validFiles.length));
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

      const fileArray = Array.from(files);
      const validFiles: File[] = [];
      const errorMessages = new Set<string>();
      const hasDirectories = directOptions?.hasDirectories ?? false;

      if (hasDirectories) {
        errorMessages.add(
          t('patientDetail.uploadAttachmentsDialog.folderNotSupported')
        );
      }

      for (const file of fileArray) {
        const validationError = validateFile(file);
        if (validationError) {
          if (hasDirectories && validationError.code === 'INVALID_FILE_TYPE') {
            continue;
          }
          errorMessages.add(
            resolveLocalizedMessage(t, validationError.message)
          );
        } else {
          validFiles.push(file);
        }
      }

      errorMessages.forEach((message) => {
        toast.error(message);
      });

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
      setPendingUploads((prev) => {
        fileToRemove = prev.find((f) => f.id === id);
        if (!fileToRemove) return prev;
        if (fileToRemove.blobUrl) {
          URL.revokeObjectURL(fileToRemove.blobUrl);
        }

        return prev.filter((f) => f.id !== id);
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
  }, [isUploading, options]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        options.setOpen(true);
      } else {
        handleCancel();
      }
    },
    [options, handleCancel]
  );

  const attachedCount = pendingUploads.filter(
    (f) => f.status === 'attached'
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
