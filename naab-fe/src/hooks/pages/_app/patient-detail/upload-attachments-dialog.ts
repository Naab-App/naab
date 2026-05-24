import { useCallback, useEffect, useState } from 'react';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { uploadFileToS3PresignedUrl } from '@/lib/convex/storage';
import { getErrorMessageMetadata } from '@/lib/errors';
import { MAX_FILE_SIZE } from '@naab/shared/uploads';
import type { TFunction } from 'i18next';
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

function getContentType(file: File): string {
  return file.type || 'application/octet-stream';
}

type PendingUploadStatus = 'uploading' | 'attached' | 'error';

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

type FileValidationError = {
  message: LocalizedMessage;
  code: string;
};

function partitionSelectedAttachmentFiles(params: {
  files: FileList | File[];
  hasDirectories: boolean;
  validateFile: (file: File) => FileValidationError | null;
  t: TFunction;
}): File[] {
  const fileArray = Array.from(params.files);
  const validFiles: File[] = [];
  const errorMessages = new Set<string>();

  if (params.hasDirectories) {
    errorMessages.add(
      params.t('patientDetail.uploadAttachmentsDialog.folderNotSupported')
    );
  }

  for (const file of fileArray) {
    const validationError = params.validateFile(file);
    if (validationError) {
      if (
        params.hasDirectories &&
        validationError.code === 'INVALID_FILE_TYPE'
      ) {
        continue;
      }
      errorMessages.add(
        resolveLocalizedMessage(params.t, validationError.message)
      );
    } else {
      validFiles.push(file);
    }
  }

  errorMessages.forEach((message) => {
    toast.error(message);
  });

  return validFiles;
}

function revokePendingUploadBlobUrls(uploads: PendingUpload[]) {
  uploads.forEach((upload) => {
    if (upload.blobUrl) {
      URL.revokeObjectURL(upload.blobUrl);
    }
  });
}

export function useUploadAttachmentsDialog(
  options: UploadAttachmentsDialogOptions
) {
  const { patientId, isOpen, setOpen, canUpload } = options;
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
  const canUploadPermission = canUpload ?? true;

  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [activeUploadCount, setActiveUploadCount] = useState(0);

  useEffect(() => {
    if (isOpen) return;
    setActiveUploadCount(0);
    setPendingUploads((prev) => {
      revokePendingUploadBlobUrls(prev);

      return [];
    });
  }, [isOpen]);

  const uploadConfigQuery = uploadsHooks.useUploadConfig();
  const maxFileSize = uploadConfigQuery.data?.maxFileSize ?? MAX_FILE_SIZE;
  const acceptedFileTypes = PATIENT_ATTACHMENT_ACCEPTED_FILE_TYPES;
  const isUploading = activeUploadCount > 0;

  const validateFile = useCallback(
    (file: File): FileValidationError | null => {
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

  const updatePendingUpload = useCallback(
    (fileId: string, patch: Partial<PendingUpload>) => {
      setPendingUploads((prev) =>
        prev.map((upload) =>
          upload.id === fileId ? { ...upload, ...patch } : upload
        )
      );
    },
    []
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
          updatePendingUpload(fileId, { progress: 10 });
        }

        const { uploadUrl, storageId } = await generateUploadUrl({
          patientId,
          contentType
        });

        if (trackPending) {
          updatePendingUpload(fileId, { progress: 30 });
        }

        await uploadFileToS3PresignedUrl(uploadUrl, file, contentType);

        if (trackPending) {
          updatePendingUpload(fileId, { progress: 80 });
        }

        const createdAttachment = await createAttachment({
          patientId,
          storageId,
          fileName: uploadOptions?.fileName ?? file.name,
          optimistic: {
            contentType,
            size: file.size,
            url: blobUrl || null
          }
        });

        if (trackPending) {
          updatePendingUpload(fileId, {
            progress: 100,
            status: 'attached',
            attachmentId: createdAttachment.id
          });
        }

        return true;
      } catch (error) {
        if (!trackPending) {
          throw error;
        }

        const errorMessage = getErrorMessageMetadata(error);

        updatePendingUpload(fileId, {
          status: 'error',
          error: {
            key: errorMessage.i18nKey,
            values: errorMessage.i18nValues,
            fallback: errorMessage.message
          }
        });

        return false;
      }
    },
    [createAttachment, generateUploadUrl, patientId, updatePendingUpload]
  );

  const selectValidFiles = useCallback(
    (files: FileList | File[], selectionOptions?: FileSelectionOptions) => {
      if (!canUploadPermission) {
        toast.error(t('errors.permissionDenied'));

        return [];
      }

      return partitionSelectedAttachmentFiles({
        files,
        hasDirectories: selectionOptions?.hasDirectories ?? false,
        validateFile,
        t
      });
    },
    [canUploadPermission, t, validateFile]
  );

  const handleFilesSelect = useCallback(
    async (
      files: FileList | File[],
      selectionOptions?: FileSelectionOptions
    ) => {
      const validFiles = selectValidFiles(files, selectionOptions);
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
    [selectValidFiles, t, uploadFileToStorage]
  );

  const handleFilesDirectUpload = useCallback(
    async (files: FileList | File[], directOptions?: DirectUploadOptions) => {
      const validFiles = selectValidFiles(files, directOptions);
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
    [selectValidFiles, t, uploadFileToStorage]
  );

  const removePendingFile = useCallback(
    (id: string) => {
      let fileToRemove: PendingUpload | undefined;
      setPendingUploads((prev) => {
        fileToRemove = prev.find((upload) => upload.id === id);
        if (!fileToRemove) return prev;
        if (fileToRemove.blobUrl) {
          URL.revokeObjectURL(fileToRemove.blobUrl);
        }

        return prev.filter((upload) => upload.id !== id);
      });
      if (fileToRemove?.attachmentId) {
        deleteAttachmentMutation.mutate(fileToRemove.attachmentId);
      }
    },
    [deleteAttachmentMutation]
  );

  const handleCancel = useCallback(() => {
    if (isUploading) return;
    setOpen(false);
  }, [isUploading, setOpen]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        setOpen(true);
      } else {
        handleCancel();
      }
    },
    [handleCancel, setOpen]
  );

  const attachedCount = pendingUploads.filter(
    (upload) => upload.status === 'attached'
  ).length;

  return {
    isOpen,
    canUpload: canUploadPermission,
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
