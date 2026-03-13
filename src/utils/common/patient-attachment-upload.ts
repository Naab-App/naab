const PDF_MIME_TYPE = 'application/pdf';

const IMAGE_EXTENSIONS = new Set([
  'apng',
  'avif',
  'bmp',
  'dib',
  'gif',
  'heic',
  'heif',
  'ico',
  'jfif',
  'jpe',
  'jpeg',
  'jpg',
  'pjp',
  'pjpeg',
  'png',
  'svg',
  'svgz',
  'tif',
  'tiff',
  'webp'
]);

interface DragDropEntry {
  isDirectory: boolean;
}

interface DragDropItemWithEntry extends DataTransferItem {
  webkitGetAsEntry?: () => DragDropEntry | null;
}

export interface PatientAttachmentDropPayload {
  files: File[];
  hasDirectories: boolean;
}

export const PATIENT_ATTACHMENT_ACCEPTED_FILE_TYPES = [
  'image/*',
  PDF_MIME_TYPE,
  '.pdf'
] as const;

function getFileExtension(fileName: string): string {
  const normalizedFileName = fileName.trim().toLowerCase();
  const lastDotIndex = normalizedFileName.lastIndexOf('.');

  if (lastDotIndex < 0) {
    return '';
  }

  return normalizedFileName.slice(lastDotIndex + 1);
}

function isDirectoryItem(item: DataTransferItem): boolean {
  const entry = (item as DragDropItemWithEntry).webkitGetAsEntry?.();

  return entry?.isDirectory === true;
}

export function isPatientAttachmentFile(file: File): boolean {
  const mimeType = file.type.trim().toLowerCase();

  if (mimeType.startsWith('image/')) {
    return true;
  }

  if (mimeType === PDF_MIME_TYPE) {
    return true;
  }

  const extension = getFileExtension(file.name);

  return extension === 'pdf' || IMAGE_EXTENSIONS.has(extension);
}

export function getPatientAttachmentDropPayload(
  dataTransfer: DataTransfer | null | undefined
): PatientAttachmentDropPayload {
  const files = Array.from(dataTransfer?.files ?? []);
  const items = Array.from(dataTransfer?.items ?? []);
  const hasDirectories = items.some((item) => isDirectoryItem(item));

  return {
    files,
    hasDirectories
  };
}
