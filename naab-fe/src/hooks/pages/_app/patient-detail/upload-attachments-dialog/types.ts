import type { LocalizedMessage } from '@/utils/common/localized-message';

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

export interface FileSelectionOptions {
  hasDirectories?: boolean;
}

export interface UploadFileToStorageOptions {
  trackPending?: boolean;
  fileName?: string;
}

export interface DirectUploadOptions extends FileSelectionOptions {
  loadingMessage?: string;
  successMessage?: string;
  errorMessage?: string;
  getFileName?: (file: File, index: number) => string;
}

export interface UploadAttachmentsDialogOptions {
  patientId: string;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  canUpload?: boolean;
}
