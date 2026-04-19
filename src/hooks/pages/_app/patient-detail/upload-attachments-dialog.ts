import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import { toast } from 'sonner';
import { PATIENT_ATTACHMENTS_PAGE_SIZE } from '@/api/patient-attachments/constants';
import { patientAttachmentsKeys } from '@/api/patient-attachments/keys';
import { createPatientAttachmentFn } from '@/api/patient-attachments/requests';
import type { PatientAttachmentListResponse } from '@/api/patient-attachments/types';
import {
  getPresignedUploadUrlFn,
  uploadToPresignedUrlFn
} from '@/api/uploads/requests';
import { type InfiniteData, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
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

function patientAttachmentsInfiniteQueryKey(patientId: string) {
  return patientAttachmentsKeys.infiniteList({
    patientId,
    limit: PATIENT_ATTACHMENTS_PAGE_SIZE
  });
}

function getContentType(file: File): string {
  return file.type || 'application/octet-stream';
}

function getFileExtension(fileName: string): string {
  const extension = fileName.split('.').pop()?.trim();

  return extension ? extension : 'bin';
}

function createAttachmentUploadFileName(
  patientId: string,
  originalFileName: string
): string {
  const extension = getFileExtension(originalFileName);

  return `attachment-${patientId}-${crypto.randomUUID()}.${extension}`;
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

type PatientAttachmentId = PatientAttachmentListResponse['data'][number]['id'];

interface CreateOptimisticAttachmentOptions {
  file: File;
  contentType: string;
  blobUrl: string;
  s3Key: string;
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
  const queryClient = useQueryClient();
  const deleteAttachmentMutation =
    api.patientAttachments.hooks.useDeletePatientAttachment({
      onError: () =>
        toast.error(t('patientDetail.attachments.deleteFailed'))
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

  const { data: uploadConfig } = api.uploads.hooks.useUploadConfig();
  const maxFileSize = uploadConfig?.maxFileSize ?? FALLBACK_MAX_FILE_SIZE;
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

  const addOptimisticAttachment = useCallback(
    async (
      optimisticAttachment: CreateOptimisticAttachmentOptions
    ): Promise<PatientAttachmentId> => {
      await queryClient.cancelQueries({
        queryKey: patientAttachmentsInfiniteQueryKey(options.patientId)
      });

      const optimisticId = crypto.randomUUID() as PatientAttachmentId;
      const now = new Date().toISOString();
      const row: PatientAttachmentListResponse['data'][number] = {
        id: optimisticId,
        patientId: options.patientId,
        organizationId: '',
        key: optimisticAttachment.s3Key,
        filename: optimisticAttachment.file.name,
        contentType: optimisticAttachment.contentType,
        size: optimisticAttachment.file.size,
        thumbnailKey: null,
        notes: null,
        url: optimisticAttachment.blobUrl,
        thumbnailUrl: optimisticAttachment.blobUrl,
        createdAt: now,
        updatedAt: now
      };

      queryClient.setQueryData<InfiniteData<PatientAttachmentListResponse>>(
        patientAttachmentsInfiniteQueryKey(options.patientId),
        (old) => {
          if (!old) {
            return {
              pages: [
                {
                  data: [row],
                  meta: {
                    total: 1,
                    page: 1,
                    limit: PATIENT_ATTACHMENTS_PAGE_SIZE,
                    totalPages: 1,
                    hasNextPage: false,
                    hasPrevPage: false
                  }
                }
              ],
              pageParams: [1]
            };
          }

          const [first, ...rest] = old.pages;
          if (!first) return old;

          return {
            ...old,
            pages: [
              {
                ...first,
                data: [row, ...first.data],
                meta: { ...first.meta, total: first.meta.total + 1 }
              },
              ...rest
            ]
          };
        }
      );

      return optimisticId;
    },
    [options.patientId, queryClient]
  );

  const removeOptimisticAttachment = useCallback(
    (optimisticId: PatientAttachmentId) => {
      queryClient.setQueryData<InfiniteData<PatientAttachmentListResponse>>(
        patientAttachmentsInfiniteQueryKey(options.patientId),
        (old) => {
          if (!old) return old;

          let decremented = false;
          const pages = old.pages.map((page) => {
            const filtered = page.data.filter(
              (attachment) => attachment.id !== optimisticId
            );
            if (filtered.length < page.data.length && !decremented) {
              decremented = true;

              return {
                ...page,
                data: filtered,
                meta: {
                  ...page.meta,
                  total: Math.max(0, page.meta.total - 1)
                }
              };
            }

            return { ...page, data: filtered };
          });

          return { ...old, pages };
        }
      );
    },
    [options.patientId, queryClient]
  );

  const replaceOptimisticAttachment = useCallback(
    (
      optimisticId: PatientAttachmentId,
      nextAttachment: PatientAttachmentListResponse['data'][number]
    ) => {
      queryClient.setQueryData<InfiniteData<PatientAttachmentListResponse>>(
        patientAttachmentsInfiniteQueryKey(options.patientId),
        (old) => {
          if (!old) return old;

          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              data: page.data.map((attachment) =>
                attachment.id === optimisticId ? nextAttachment : attachment
              )
            }))
          };
        }
      );
    },
    [options.patientId, queryClient]
  );

  const uploadFileToS3 = useCallback(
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

        const fileName = createAttachmentUploadFileName(
          options.patientId,
          file.name
        );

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
          prev.map((f) => (f.id === fileId ? { ...f, progress: 80 } : f))
        );

        const optimisticId = await addOptimisticAttachment({
          file,
          contentType,
          blobUrl,
          s3Key: presigned.key
        });

        let createdAttachmentId: string | undefined;
        try {
          const createdAttachment = await createPatientAttachmentFn({
            patientId: options.patientId,
            key: presigned.key,
            filename: file.name,
            contentType,
            size: file.size
          });
          createdAttachmentId = createdAttachment.id;

          const nextRow =
            contentType.startsWith('image/')
              ? {
                  ...createdAttachment,
                  url: blobUrl,
                  thumbnailUrl: blobUrl
                }
              : createdAttachment;

          replaceOptimisticAttachment(optimisticId, nextRow);
        } catch (error) {
          removeOptimisticAttachment(optimisticId);
          throw error;
        }

        setPendingUploads((prev) =>
          prev.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  progress: 100,
                  status: 'attached',
                  attachmentId: createdAttachmentId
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
    [
      addOptimisticAttachment,
      options.patientId,
      removeOptimisticAttachment,
      replaceOptimisticAttachment
    ]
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
          errorMessages.add(resolveLocalizedMessage(t, validationError.message));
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
          validFiles.map((file) => uploadFileToS3(file))
        );

        if (results.some((result) => !result)) {
          toast.error(t('patientDetail.uploadAttachmentsDialog.attachFailed'));
        }
      } finally {
        setActiveUploadCount((prev) => Math.max(0, prev - validFiles.length));
      }
    },
    [canUploadPermission, t, uploadFileToS3, validateFile]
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
