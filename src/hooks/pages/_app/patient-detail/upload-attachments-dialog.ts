import { useCallback, useEffect, useState } from 'react';
import type { PatientAttachment } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import { useMutation as useConvexMutation } from '@/lib/convex/convex-react-bindings';
import { uploadFileToConvexStorage } from '@/lib/convex/convex-storage-upload';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import type { FunctionArgs } from 'convex/server';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { getApiErrorMessageMetadata } from '@/utils/common/handle-api-error';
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

export function useUploadAttachmentsDialog(
  options: UploadAttachmentsDialogOptions
) {
  const { t } = useTranslation();
  const generateUploadUrl = useConvexMutation(
    convexApi.patientAttachments.generateUploadUrl
  );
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

  const formatMaxSize = useCallback((bytes: number) => {
    const sizeMb = bytes / 1024 / 1024;

    return sizeMb % 1 === 0 ? `${sizeMb}` : sizeMb.toFixed(1);
  }, []);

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

      const maxSizeLabel = formatMaxSize(maxFileSize);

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
    [formatMaxSize, maxFileSize, t]
  );

  const uploadFileToStorage = useCallback(
    async (file: File): Promise<boolean> => {
      const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const contentType = getContentType(file);
      const blobUrl = URL.createObjectURL(file);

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

      try {
        setPendingUploads((prev) =>
          prev.map((f) => (f.id === fileId ? { ...f, progress: 10 } : f))
        );

        if (!convexClient) {
          throw new Error('Convex client is not configured');
        }

        const { uploadUrl } = await generateUploadUrl({
          patientId: options.patientId
        });

        setPendingUploads((prev) =>
          prev.map((f) => (f.id === fileId ? { ...f, progress: 30 } : f))
        );

        const storageId = await uploadFileToConvexStorage(
          uploadUrl,
          file,
          contentType
        );

        setPendingUploads((prev) =>
          prev.map((f) => (f.id === fileId ? { ...f, progress: 80 } : f))
        );

        const created = await convexClient.mutation(
          convexApi.patientAttachments.confirmUpload,
          castConvexArgs<
            FunctionArgs<typeof convexApi.patientAttachments.confirmUpload>
          >({
            patientId: options.patientId,
            storageId,
            fileName: file.name
          })
        );

        const createdAttachment = created as PatientAttachment;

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

        return true;
      } catch (error) {
        const errorMessage = getApiErrorMessageMetadata(error);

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
    [generateUploadUrl, options.patientId]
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
        deleteAttachmentMutation.mutate({
          attachmentId: fileToRemove.attachmentId,
          patientId: options.patientId
        });
      }
    },
    [deleteAttachmentMutation, options.patientId]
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
    removePendingFile,
    validateFile,
    pendingUploads,
    isUploading,
    acceptedFileTypes,
    maxFileSize,
    attachedCount
  };
}
