export interface DragDropEntry {
  isDirectory: boolean;
}

export interface DragDropItemWithEntry {
  webkitGetAsEntry?: () => DragDropEntry | null;
}

export interface PatientAttachmentDropPayload {
  files: File[];
  hasDirectories: boolean;
}

export type PatientAttachmentDragClass =
  | 'has_allowed'
  | 'only_disallowed'
  | 'indeterminate';

export type FileItemHint = 'allowed' | 'disallowed' | 'unknown';

export type DataTransferItemWithFsHandle = DataTransferItem & {
  getAsFileSystemHandle?: () => Promise<FileSystemHandle | null>;
};
