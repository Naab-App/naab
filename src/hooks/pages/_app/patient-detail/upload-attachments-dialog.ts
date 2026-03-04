import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import { patientAttachmentsKeys } from '@/api/patient-attachments/keys';
import { createPatientAttachmentFn } from '@/api/patient-attachments/requests';
import type { PatientAttachmentListResponse } from '@/api/patient-attachments/types';
import {
  getPresignedUploadUrlFn,
  uploadToPresignedUrlFn
} from '@/api/uploads/requests';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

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

  useEffect(() => {
    if (options.isOpen) return;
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
        const errorMessage = getApiErrorMessage(error);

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

  const handleSubmit = useCallback(async () => {
    if (!canUploadPermission) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    const uploadedFiles = pendingUploads.filter(
      (f) => f.status === 'uploaded' && f.s3Key
    );
    if (uploadedFiles.length === 0) return;

    const blobUrlsToRevoke = uploadedFiles
      .map((f) => f.blobUrl)
      .filter(Boolean);

    setPendingUploads([]);
    options.setOpen(false);
    toast.success(t('patientDetail.uploadAttachmentsDialog.uploadSuccess'));

    await queryClient.cancelQueries({
      queryKey: patientAttachmentsKeys.lists(),
      exact: false
    });

    const now = new Date().toISOString();
    const optimisticItems = uploadedFiles.map((upload) => ({
      id: crypto.randomUUID(),
      patientId: options.patientId,
      organizationId: '',
      key: upload.s3Key!,
      filename: upload.file.name,
      contentType: upload.contentType,
      size: upload.file.size,
      thumbnailKey: null,
      notes: null,
      url: upload.blobUrl,
      thumbnailUrl: upload.blobUrl,
      createdAt: now,
      updatedAt: now
    }));

    queryClient.setQueriesData<PatientAttachmentListResponse>(
      { queryKey: patientAttachmentsKeys.lists() },
      (old) => {
        if (!old) return old;

        return {
          ...old,
          data: [...optimisticItems, ...old.data],
          meta: { ...old.meta, total: old.meta.total + optimisticItems.length }
        };
      }
    );

    try {
      const results = await Promise.allSettled(
        uploadedFiles.map((upload) =>
          createPatientAttachmentFn({
            patientId: options.patientId,
            key: upload.s3Key!,
            filename: upload.file.name,
            contentType: upload.contentType,
            size: upload.file.size
          })
        )
      );

      const createdAttachmentIds = results.flatMap((result, index) => {
        if (result.status !== 'fulfilled') {
          return [];
        }
        const optimisticItem = optimisticItems[index];
        if (!optimisticItem) {
          return [];
        }

        return [
          {
            tempId: optimisticItem.id,
            serverId: result.value.id
          }
        ];
      });

      if (createdAttachmentIds.length > 0) {
        const tempToServerId = new Map(
          createdAttachmentIds.map((item) => [item.tempId, item.serverId])
        );

        queryClient.setQueriesData<PatientAttachmentListResponse>(
          { queryKey: patientAttachmentsKeys.lists() },
          (old) => {
            if (!old) return old;

            return {
              ...old,
              data: old.data.map((attachment) => {
                const serverId = tempToServerId.get(
                  attachment.id as `${string}-${string}-${string}-${string}-${string}`
                );
                if (!serverId) return attachment;

                return {
                  ...attachment,
                  id: serverId as unknown as `${string}-${string}-${string}-${string}-${string}`
                };
              })
            };
          }
        );
      }

      const failedCount = results.filter((r) => r.status === 'rejected').length;
      if (failedCount > 0) {
        toast.error(t('patientDetail.uploadAttachmentsDialog.attachFailed'));
      }
    } catch {
      toast.error(t('patientDetail.uploadAttachmentsDialog.attachFailed'));
    } finally {
      await queryClient.invalidateQueries({
        queryKey: patientAttachmentsKeys.all
      });
      blobUrlsToRevoke.forEach((url) => URL.revokeObjectURL(url));
    }
  }, [canUploadPermission, pendingUploads, options, queryClient, t]);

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

  const uploadedCount = pendingUploads.filter(
    (f) => f.status === 'uploaded'
  ).length;
  const hasUploadedFiles = uploadedCount > 0;
  const hasFailedUploads = pendingUploads.some((f) => f.status === 'error');
  const canSubmit = hasUploadedFiles && !isUploading;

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
    acceptedFileTypes,
    maxFileSize,
    hasUploadedFiles,
    hasFailedUploads,
    canSubmit,
    uploadedCount
  };
}
