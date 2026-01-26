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
const FALLBACK_MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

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

export interface UploadingFile {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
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

  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const allowedTypes = useMemo(
    () => uploadConfigQuery.data?.allowedImageTypes ?? FALLBACK_ALLOWED_TYPES,
    [uploadConfigQuery.data?.allowedImageTypes]
  );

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

  const addOptimisticAttachment = useCallback(
    (
      file: File,
      contentType: string
    ): { attachment: PatientAttachment; blobUrl: string } => {
      const blobUrl = URL.createObjectURL(file);
      const optimisticAttachment: PatientAttachment = {
        id: `temp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        patientId: options.patientId,
        organizationId: '',
        key: '',
        filename: file.name,
        contentType,
        size: file.size,
        thumbnailKey: null,
        notes: null,
        url: blobUrl,
        thumbnailUrl: blobUrl,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      queryClient.setQueryData<PatientAttachmentListResponse>(
        patientAttachmentsKeys.list({ patientId: options.patientId }),
        (old) => {
          if (!old) {
            return {
              data: [optimisticAttachment],
              meta: {
                page: 1,
                limit: 20,
                total: 1,
                totalPages: 1,
                hasNextPage: false,
                hasPrevPage: false
              }
            };
          }
          return {
            ...old,
            data: [optimisticAttachment, ...old.data],
            meta: {
              ...old.meta,
              total: old.meta.total + 1
            }
          };
        }
      );

      return { attachment: optimisticAttachment, blobUrl };
    },
    [queryClient, options.patientId]
  );

  const replaceOptimisticAttachment = useCallback(
    (tempId: string, realAttachment: PatientAttachment) => {
      queryClient.setQueryData<PatientAttachmentListResponse>(
        patientAttachmentsKeys.list({ patientId: options.patientId }),
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((att) =>
              att.id === tempId ? realAttachment : att
            )
          };
        }
      );
    },
    [queryClient, options.patientId]
  );

  const removeOptimisticAttachment = useCallback(
    (tempId: string) => {
      queryClient.setQueryData<PatientAttachmentListResponse>(
        patientAttachmentsKeys.list({ patientId: options.patientId }),
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.filter((att) => att.id !== tempId),
            meta: {
              ...old.meta,
              total: Math.max(0, old.meta.total - 1)
            }
          };
        }
      );
    },
    [queryClient, options.patientId]
  );

  const uploadFile = useCallback(
    async (file: File): Promise<void> => {
      const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      setUploadingFiles((prev) => [
        ...prev,
        { id: fileId, file, progress: 0, status: 'pending' }
      ]);

      let optimisticId: string | null = null;
      let blobUrl: string | null = null;

      try {
        const contentType = getContentType(file);
        const optimistic = addOptimisticAttachment(file, contentType);
        optimisticId = optimistic.attachment.id;
        blobUrl = optimistic.blobUrl;

        setUploadingFiles((prev) =>
          prev.map((f) =>
            f.id === fileId ? { ...f, status: 'uploading', progress: 10 } : f
          )
        );

        const extension = file.name.split('.').pop() || 'bin';
        const fileName = `attachment-${options.patientId}-${Date.now()}.${extension}`;

        const presigned = await getPresignedUploadUrlFn({
          category: 'document',
          fileName,
          contentType,
          entityId: options.patientId
        });

        setUploadingFiles((prev) =>
          prev.map((f) => (f.id === fileId ? { ...f, progress: 30 } : f))
        );

        await uploadToPresignedUrlFn(presigned.uploadUrl, file);

        setUploadingFiles((prev) =>
          prev.map((f) => (f.id === fileId ? { ...f, progress: 70 } : f))
        );

        const attachmentData: CreatePatientAttachmentRequest = {
          patientId: options.patientId,
          key: presigned.key,
          filename: file.name,
          contentType,
          size: file.size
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

        const realAttachment = (await response.json()) as PatientAttachment;

        replaceOptimisticAttachment(optimisticId, realAttachment);

        if (blobUrl) {
          URL.revokeObjectURL(blobUrl);
        }

        setUploadingFiles((prev) =>
          prev.map((f) =>
            f.id === fileId ? { ...f, progress: 100, status: 'success' } : f
          )
        );
      } catch (error) {
        if (optimisticId) {
          removeOptimisticAttachment(optimisticId);
        }
        if (blobUrl) {
          URL.revokeObjectURL(blobUrl);
        }

        const errorMessage =
          error instanceof Error
            ? error.message
            : t('patientDetail.uploadAttachmentsDialog.uploadFailed');

        toast.error(errorMessage);

        setUploadingFiles((prev) =>
          prev.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  status: 'error',
                  error: errorMessage
                }
              : f
          )
        );
      }
    },
    [
      options.patientId,
      addOptimisticAttachment,
      replaceOptimisticAttachment,
      removeOptimisticAttachment,
      t
    ]
  );

  const handleUploadSuccess = useCallback(
    async (file: File) => {
      const validationError = validateFile(file);
      if (validationError) {
        return;
      }

      setIsUploading(true);
      await uploadFile(file);
      setIsUploading(false);
      setUploadingFiles((current) => {
        const hasError = current.some((f) => f.status === 'error');
        if (!hasError) {
          toast.success(
            t('patientDetail.uploadAttachmentsDialog.uploadSuccess')
          );
        }
        return [];
      });
      options.setOpen(false);
    },
    [validateFile, uploadFile, options, t]
  );

  const handleClose = useCallback(() => {
    if (!isUploading) {
      setUploadingFiles([]);
      options.setOpen(false);
    }
  }, [isUploading, options]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        options.setOpen(true);
      } else {
        handleClose();
      }
    },
    [options, handleClose]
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

  const hasSuccessfulUploads = uploadingFiles.some(
    (f) => f.status === 'success'
  );
  const hasFailedUploads = uploadingFiles.some((f) => f.status === 'error');

  return {
    isOpen: options.isOpen,
    handleOpenChange,
    handleClose,
    handleUploadSuccess,
    validateFile,
    uploadingFiles,
    isUploading,
    isStorageEnabled,
    acceptedFileTypes,
    maxFileSize,
    hasSuccessfulUploads,
    hasFailedUploads
  };
}
