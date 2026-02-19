import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import { patientAttachmentsKeys } from '@/api/patient-attachments/keys';
import type {
  CreatePatientAttachmentRequest,
  PatientAttachment,
  PatientAttachmentListResponse
} from '@/api/patient-attachments/types';
import {
  getPresignedUploadUrlFn,
  uploadToPresignedUrlFn
} from '@/api/uploads/requests';
import { appEnv } from '@/config/env';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

const FALLBACK_MAX_FILE_SIZE = 10 * 1024 * 1024;

function getContentType(file: File): string {
  return file.type || 'application/octet-stream';
}

export type PendingUploadStatus = 'uploading' | 'uploaded' | 'error';

export interface PendingUpload {
  id: string;
  file: File;
  progress: number;
  status: PendingUploadStatus;
  error?: string;
  s3Key?: string;
  contentType: string;
  blobUrl: string;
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

export function useUploadAttachmentsDialog(
  options: UploadAttachmentsDialogOptions
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const canUploadPermission = options.canUpload ?? true;

  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!options.isOpen) return;
    setPendingUploads((prev) => {
      prev.forEach((f) => {
        if (f.blobUrl) URL.revokeObjectURL(f.blobUrl);
      });

      return [];
    });
  }, [options.isOpen]);

  const { data: uploadConfig } = api.uploads.hooks.useUploadConfig();
  const maxFileSize = uploadConfig?.maxFileSize ?? FALLBACK_MAX_FILE_SIZE;

  const acceptedFileTypes = useMemo(() => {
    return [];
  }, []);

  const formatMaxSize = useCallback((bytes: number) => {
    const sizeMb = bytes / 1024 / 1024;

    return sizeMb % 1 === 0 ? `${sizeMb}` : sizeMb.toFixed(1);
  }, []);

  const validateFile = useCallback(
    (file: File): { message: string; code: string } | null => {
      if (file.size > maxFileSize) {
        return {
          message: t('patientDetail.uploadAttachmentsDialog.fileTooLarge', {
            size: formatMaxSize(maxFileSize)
          }),
          code: 'FILE_TOO_LARGE'
        };
      }

      return null;
    },
    [formatMaxSize, maxFileSize, t]
  );

  const uploadFileToS3 = useCallback(
    async (file: File): Promise<void> => {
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

        const extension = file.name.split('.').pop() || 'bin';
        const fileName = `attachment-${options.patientId}-${Date.now()}.${extension}`;

        const presigned = await getPresignedUploadUrlFn({
          category: 'document',
          fileName,
          contentType,
          entityId: options.patientId
        });

        setPendingUploads((prev) =>
          prev.map((f) => (f.id === fileId ? { ...f, progress: 30 } : f))
        );

        await uploadToPresignedUrlFn(presigned.uploadUrl, file);

        setPendingUploads((prev) =>
          prev.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  progress: 100,
                  status: 'uploaded',
                  s3Key: presigned.key
                }
              : f
          )
        );
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : t('patientDetail.uploadAttachmentsDialog.uploadFailed');

        setPendingUploads((prev) =>
          prev.map((f) =>
            f.id === fileId ? { ...f, status: 'error', error: errorMessage } : f
          )
        );
      }
    },
    [options.patientId, t]
  );

  const handleFilesSelect = useCallback(
    async (files: FileList | File[]) => {
      if (!canUploadPermission) {
        toast.error(t('errors.permissionDenied'));

        return;
      }
      const fileArray = Array.from(files);
      const validFiles: File[] = [];

      for (const file of fileArray) {
        const validationError = validateFile(file);
        if (validationError) {
          toast.error(validationError.message);
        } else {
          validFiles.push(file);
        }
      }

      if (validFiles.length === 0) return;

      setIsUploading(true);
      await Promise.all(validFiles.map((file) => uploadFileToS3(file)));
      setIsUploading(false);
    },
    [canUploadPermission, validateFile, uploadFileToS3, t]
  );

  const removePendingFile = useCallback((id: string) => {
    setPendingUploads((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.blobUrl) {
        URL.revokeObjectURL(file.blobUrl);
      }

      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const attachPendingFiles = useCallback(async (): Promise<boolean> => {
    const uploadedFiles = pendingUploads.filter(
      (f) => f.status === 'uploaded' && f.s3Key
    );

    if (uploadedFiles.length === 0) return false;

    const results = await Promise.allSettled(
      uploadedFiles.map(async (upload) => {
        const key = upload.s3Key;
        if (!key) {
          throw new Error('Missing upload key');
        }

        const attachmentData: CreatePatientAttachmentRequest = {
          patientId: options.patientId,
          key,
          filename: upload.file.name,
          contentType: upload.contentType,
          size: upload.file.size
        };

        const response = await fetch(
          `${appEnv.VITE_API_BASE_URL}/api/v1/patient-attachments`,
          {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(attachmentData)
          }
        );

        if (!response.ok) {
          throw new Error('Failed to create attachment record');
        }

        return (await response.json()) as PatientAttachment;
      })
    );

    const successfulAttachments = results
      .filter(
        (r): r is PromiseFulfilledResult<PatientAttachment> =>
          r.status === 'fulfilled'
      )
      .map((r) => r.value);

    if (successfulAttachments.length > 0) {
      queryClient.setQueryData<PatientAttachmentListResponse>(
        patientAttachmentsKeys.list({ patientId: options.patientId }),
        (old) => {
          if (!old) {
            return {
              data: successfulAttachments,
              meta: {
                page: 1,
                limit: 20,
                total: successfulAttachments.length,
                totalPages: 1,
                hasNextPage: false,
                hasPrevPage: false
              }
            };
          }

          return {
            ...old,
            data: [...successfulAttachments, ...old.data],
            meta: {
              ...old.meta,
              total: old.meta.total + successfulAttachments.length
            }
          };
        }
      );
    }

    const failedCount = results.filter((r) => r.status === 'rejected').length;

    return failedCount === 0;
  }, [pendingUploads, options.patientId, queryClient]);

  const handleSubmit = useCallback(async () => {
    if (!canUploadPermission) {
      toast.error(t('errors.permissionDenied'));

      return;
    }
    const uploadedCount = pendingUploads.filter(
      (f) => f.status === 'uploaded'
    ).length;
    if (uploadedCount === 0) return;

    setIsSubmitting(true);
    const success = await attachPendingFiles();
    setIsSubmitting(false);

    if (success) {
      toast.success(t('patientDetail.uploadAttachmentsDialog.uploadSuccess'));
      options.setOpen(false);
    } else {
      toast.error(t('patientDetail.uploadAttachmentsDialog.attachFailed'));
    }
  }, [canUploadPermission, pendingUploads, attachPendingFiles, options, t]);

  const handleCancel = useCallback(() => {
    if (isUploading || isSubmitting) return;
    options.setOpen(false);
  }, [isUploading, isSubmitting, options]);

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

  const uploadedCount = pendingUploads.filter(
    (f) => f.status === 'uploaded'
  ).length;
  const hasUploadedFiles = uploadedCount > 0;
  const hasFailedUploads = pendingUploads.some((f) => f.status === 'error');
  const canSubmit = hasUploadedFiles && !isUploading && !isSubmitting;

  return {
    isOpen: options.isOpen,
    handleOpenChange,
    handleCancel,
    handleSubmit,
    handleFilesSelect,
    removePendingFile,
    validateFile,
    pendingUploads,
    isUploading,
    isSubmitting,
    acceptedFileTypes,
    maxFileSize,
    hasUploadedFiles,
    hasFailedUploads,
    canSubmit,
    uploadedCount
  };
}
