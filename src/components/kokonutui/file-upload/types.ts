export interface FileError {
  message: string;
  code: string;
}

export type FileItemStatus = 'uploading' | 'completed' | 'error';

export interface FileItem {
  id: string;
  file: File;
  progress: number;
  status: FileItemStatus;
  error?: FileError;
  timeRemaining?: number;
}

export interface FileUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFilesAttach?: (files: File[]) => void;
  acceptedFileTypes?: string[];
  maxFileSize?: number;
  maxFiles?: number;
  validateFile?: (file: File) => FileError | null;
  uploadDelay?: number;
  title?: string;
  description?: string;
}

export interface FileUploadProps {
  onUploadSuccess?: (file: File) => void;
  onUploadError?: (error: FileError) => void;
  acceptedFileTypes?: string[];
  maxFileSize?: number;
  currentFile?: File | null;
  onFileRemove?: () => void;
  uploadDelay?: number;
  validateFile?: (file: File) => FileError | null;
  className?: string;
}
