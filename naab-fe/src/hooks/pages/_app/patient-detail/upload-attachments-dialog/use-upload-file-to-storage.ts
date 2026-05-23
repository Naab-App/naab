import { useCallback } from 'react';
import { hooks as patientAttachmentsHooks } from '@/lib/convex/data/patient-attachments';
import { uploadFileToS3PresignedUrl } from '@/lib/convex/storage';
import { getErrorMessageMetadata } from '@/lib/errors';
import type { PendingUpload } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/types';
import {
  createPendingUploadId,
  revokePendingUploadBlobUrls
} from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/pending-upload-utils';
import { getContentType } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/validate-file';
import type { UploadFileToStorageOptions } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/types';

interface UseUploadFileToStorageOptions {
  patientId: string;
  setPendingUploads: React.Dispatch<React.SetStateAction<PendingUpload[]>>;
  generateUploadUrl: ReturnType<
    typeof patientAttachmentsHooks.useGeneratePatientAttachmentUploadUrl
  >['mutateAsync'];
  createAttachment: ReturnType<
    typeof patientAttachmentsHooks.useCreatePatientAttachment
  >['mutateAsync'];
}

function updatePendingUploadProgress(
  setPendingUploads: React.Dispatch<React.SetStateAction<PendingUpload[]>>,
  fileId: string,
  progress: number
) {
  setPendingUploads((previous) =>
    previous.map((upload) =>
      upload.id === fileId ? { ...upload, progress } : upload
    )
  );
}

export function useUploadFileToStorage(options: UseUploadFileToStorageOptions) {
  return useCallback(
    async (
      file: File,
      uploadOptions?: UploadFileToStorageOptions
    ): Promise<boolean> => {
      const fileId = createPendingUploadId();
      const contentType = getContentType(file);
      const trackPending = uploadOptions?.trackPending ?? true;
      const blobUrl = trackPending ? URL.createObjectURL(file) : '';

      if (trackPending) {
        options.setPendingUploads((previous) => [
          ...previous,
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
          updatePendingUploadProgress(options.setPendingUploads, fileId, 10);
        }

        const { uploadUrl, storageId } = await options.generateUploadUrl({
          patientId: options.patientId,
          contentType
        });

        if (trackPending) {
          updatePendingUploadProgress(options.setPendingUploads, fileId, 30);
        }

        await uploadFileToS3PresignedUrl(uploadUrl, file, contentType);

        if (trackPending) {
          updatePendingUploadProgress(options.setPendingUploads, fileId, 80);
        }

        const createdAttachment = await options.createAttachment({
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
          options.setPendingUploads((previous) =>
            previous.map((upload) =>
              upload.id === fileId
                ? {
                    ...upload,
                    progress: 100,
                    status: 'attached',
                    attachmentId: createdAttachment.id
                  }
                : upload
            )
          );
        }

        return true;
      } catch (error) {
        if (!trackPending) {
          throw error;
        }

        const errorMessage = getErrorMessageMetadata(error);

        options.setPendingUploads((previous) =>
          previous.map((upload) =>
            upload.id === fileId
              ? {
                  ...upload,
                  status: 'error',
                  error: {
                    key: errorMessage.i18nKey,
                    values: errorMessage.i18nValues,
                    fallback: errorMessage.message
                  }
                }
              : upload
          )
        );

        return false;
      }
    },
    [
      options.createAttachment,
      options.generateUploadUrl,
      options.patientId,
      options.setPendingUploads
    ]
  );
}

export function resetPendingUploadsOnClose(
  setActiveUploadCount: React.Dispatch<React.SetStateAction<number>>,
  setPendingUploads: React.Dispatch<React.SetStateAction<PendingUpload[]>>
) {
  setActiveUploadCount(0);
  setPendingUploads((previous) => {
    revokePendingUploadBlobUrls(previous);

    return [];
  });
}
