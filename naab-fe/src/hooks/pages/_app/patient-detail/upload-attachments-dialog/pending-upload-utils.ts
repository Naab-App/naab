import type { PendingUpload } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog/types';

export function revokePendingUploadBlobUrls(uploads: PendingUpload[]) {
  uploads.forEach((upload) => {
    if (upload.status === 'attached') return;
    if (upload.blobUrl) {
      URL.revokeObjectURL(upload.blobUrl);
    }
  });
}

export function createPendingUploadId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}
