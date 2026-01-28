import { useCallback, useMemo, useState } from 'react';

import { patientAttachmentsKeys } from '@/api/patient-attachments/keys';
import type {
  CreatePatientAttachmentRequest,
  PatientAttachment,
  PatientAttachmentListResponse
} from '@/api/patient-attachments/types';
import {
  getPresignedUploadUrlFn,
  uploadToPresignedUrlFn,
  uploads
} from '@/api/uploads';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

const FALLBACK_ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
];
const FALLBACK_MAX_FILE_SIZE = 10 * 1024 * 1024;

const EXTENSION_MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

function getContentType(file: File): string {
  if (file.type) return file.type;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return EXTENSION_MIME_MAP[extension] ?? 'application/octet-stream';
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
}

export function useUploadAttachmentsDialog(
  options: UploadAttachmentsDialogOptions
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const uploadConfigQuery = uploads.useUploadConfig();

  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const maxFileSize = useMemo(
    () => uploadConfigQuery.data?.maxFileSize ?? FALLBACK_MAX_FILE_SIZE,
    [uploadConfigQuery.data?.maxFileSize]
  );

  const formatMaxSize = useCallback((bytes: number) => {
    const sizeMb = bytes / 1024 / 1024;
    return sizeMb % 1 === 0 ? `${sizeMb}` : sizeMb.toFixed(1);
  }, []);

  const validateFile = useCallback(
    (file: File): { message: string; code: string } | null => {
      if (uploadConfigQuery.data && !uploadConfigQuery.data.enabled) {
        return {
          message: t('patientDetail.uploadAttachmentsDialog.uploadDisabled'),
          code: 'UPLOAD_DISABLED'
        };
      }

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
    [uploadConfigQuery.data, maxFileSize, formatMaxSize, t]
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
              ? { ...f, progress: 100, status: 'uploaded', s3Key: presigned.key }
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
            f.id === fileId
              ? { ...f, status: 'error', error: errorMessage }
              : f
          )
        );
      }
    },
    [options.patientId, t]
  );

  const handleFilesSelect = useCallback(
    async (files: FileList | File[]) => {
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
    [validateFile, uploadFileToS3]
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
        const attachmentData: CreatePatientAttachmentRequest = {
          patientId: options.patientId,
          key: upload.s3Key!,
          filename: upload.file.name,
          contentType: upload.contentType,
          size: upload.file.size
        };

        const response = await fetch(
          `${import.meta.env.VITE_API_BASE_URL}/api/v1/patient-attachments`,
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
    const uploadedCount = pendingUploads.filter(
      (f) => f.status === 'uploaded'
    ).length;
    if (uploadedCount === 0) return;

    setIsSubmitting(true);
    const success = await attachPendingFiles();
    setIsSubmitting(false);

    if (success) {
      toast.success(t('patientDetail.uploadAttachmentsDialog.uploadSuccess'));
      pendingUploads.forEach((f) => {
        if (f.blobUrl) URL.revokeObjectURL(f.blobUrl);
      });
      setPendingUploads([]);
      options.setOpen(false);
    } else {
      toast.error(t('patientDetail.uploadAttachmentsDialog.attachFailed'));
    }
  }, [pendingUploads, attachPendingFiles, options, t]);

  const handleCancel = useCallback(() => {
    if (isUploading || isSubmitting) return;

    pendingUploads.forEach((f) => {
      if (f.blobUrl) URL.revokeObjectURL(f.blobUrl);
    });
    setPendingUploads([]);
    options.setOpen(false);
  }, [isUploading, isSubmitting, pendingUploads, options]);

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

  const isStorageEnabled = uploadConfigQuery.data?.enabled ?? true;

  const acceptedFileTypes = useMemo(() => {
    return [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
  }, []);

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
    isStorageEnabled,
    acceptedFileTypes,
    maxFileSize,
    hasUploadedFiles,
    hasFailedUploads,
    canSubmit,
    uploadedCount
  };
}
