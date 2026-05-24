import type {
  DataTransferItemWithFsHandle,
  DragDropItemWithEntry,
  FileItemHint,
  PatientAttachmentDragClass,
  PatientAttachmentDropPayload
} from '@/@types/common/utils/patient-attachment-upload';

export type {
  PatientAttachmentDragClass,
  PatientAttachmentDropPayload
} from '@/@types/common/utils/patient-attachment-upload';

export { PATIENT_ATTACHMENT_ACCEPTED_FILE_TYPES } from '@/constants/common/patient-attachment-upload';

const PDF_MIME_TYPE = 'application/pdf';
const PATH_SNIFF_MIME_TYPES = new Set(['text/uri-list', 'text/plain']);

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

function getFileExtension(fileName: string): string {
  const normalizedFileName = fileName.trim().toLowerCase();
  const lastDotIndex = normalizedFileName.lastIndexOf('.');

  return lastDotIndex < 0 ? '' : normalizedFileName.slice(lastDotIndex + 1);
}

function isAllowedMime(mimeType: string): boolean {
  const normalized = mimeType.trim().toLowerCase();

  return normalized.startsWith('image/') || normalized === PDF_MIME_TYPE;
}

function isAllowedExtension(extension: string): boolean {
  return extension === 'pdf' || IMAGE_EXTENSIONS.has(extension);
}

function isDirectoryItem(item: DataTransferItem): boolean {
  const entry = (item as DragDropItemWithEntry).webkitGetAsEntry?.();

  return entry?.isDirectory === true;
}

export function isPatientAttachmentFile(file: File): boolean {
  if (isAllowedMime(file.type)) {
    return true;
  }

  return isAllowedExtension(getFileExtension(file.name));
}

export function isPatientAttachmentImageFile(file: File): boolean {
  const normalizedMime = file.type.trim().toLowerCase();
  if (normalizedMime.startsWith('image/')) {
    return true;
  }

  return IMAGE_EXTENSIONS.has(getFileExtension(file.name));
}

export function getPatientAttachmentDropPayload(
  dataTransfer: DataTransfer | null | undefined
): PatientAttachmentDropPayload {
  const files = Array.from(dataTransfer?.files ?? []);

  return {
    files,
    hasDirectories: Array.from(dataTransfer?.items ?? []).some(isDirectoryItem)
  };
}

function extensionToHint(extension: string): FileItemHint {
  if (!extension) {
    return 'unknown';
  }

  return isAllowedExtension(extension) ? 'allowed' : 'disallowed';
}

function fileNameToHint(fileName: string): FileItemHint {
  const extension = getFileExtension(fileName);

  return extension ? extensionToHint(extension) : 'disallowed';
}

function fileToHint(file: File): FileItemHint {
  return isPatientAttachmentFile(file) ? 'allowed' : 'disallowed';
}

function extensionsFromPathData(raw: string): string[] {
  const extensions: string[] = [];

  for (const line of raw.split(/\r?\n/)) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith('#')) {
      continue;
    }
    const fileName =
      decodeURIComponent(trimmedLine.replace(/^file:\/\//i, ''))
        .split(/[/\\]/)
        .pop() ?? '';
    const extension = getFileExtension(fileName);
    if (extension) {
      extensions.push(extension);
    }
  }

  return extensions;
}

function collectExtensionsFromDataTransferSniff(
  dataTransfer: DataTransfer | null | undefined
): string[] {
  if (!dataTransfer?.types?.length) {
    return [];
  }

  const extensions: string[] = [];

  for (const mimeType of dataTransfer.types) {
    if (!PATH_SNIFF_MIME_TYPES.has(mimeType)) {
      continue;
    }
    try {
      const raw = dataTransfer.getData(mimeType);
      if (raw?.trim()) {
        extensions.push(...extensionsFromPathData(raw));
      }
    } catch {
      // getData may throw during drag in some browsers.
    }
  }

  return extensions;
}

function getFileItemFromDataTransferItem(
  item: DataTransferItem
): File | null {
  const asFile = item.getAsFile();
  if (asFile) {
    return asFile;
  }

  const mozItem = item as { mozGetAsFile?: (name: string) => File | null };

  return mozItem.mozGetAsFile?.('file') ?? null;
}

function classifyDataTransferFileItem(item: DataTransferItem): FileItemHint {
  if (item.kind !== 'file') {
    return 'unknown';
  }

  const mime = item.type.trim().toLowerCase();
  if (mime && mime !== 'application/octet-stream') {
    return isAllowedMime(mime) ? 'allowed' : 'disallowed';
  }

  const asFile = getFileItemFromDataTransferItem(item);
  if (asFile) {
    return fileToHint(asFile);
  }

  const entry = item.webkitGetAsEntry();
  if (entry?.isDirectory) {
    return 'unknown';
  }
  if (entry?.isFile) {
    const fromName = entry.name?.trim();
    const fromPath = entry.fullPath?.split(/[/\\]/).filter(Boolean).pop();
    const fileName = fromName || fromPath || '';
    if (fileName) {
      return fileNameToHint(fileName);
    }
  }

  return 'unknown';
}

function aggregateHints(hints: FileItemHint[]): PatientAttachmentDragClass {
  return hints.includes('allowed')
    ? 'has_allowed'
    : hints.includes('disallowed')
      ? 'only_disallowed'
      : 'indeterminate';
}

export function classifyPatientAttachmentDrag(
  dataTransfer: DataTransfer | null | undefined
): PatientAttachmentDragClass {
  if (!dataTransfer) {
    return 'indeterminate';
  }

  const hints = collectExtensionsFromDataTransferSniff(dataTransfer).map(
    extensionToHint
  );
  const files = Array.from(dataTransfer.files ?? []);

  if (files.length > 0) {
    hints.push(...files.map(fileToHint));
  } else {
    for (const item of dataTransfer.items ?? []) {
      if (item.kind === 'file') {
        hints.push(classifyDataTransferFileItem(item));
      }
    }
  }

  return aggregateHints(hints);
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

async function hintsFromFileSystemHandles(
  dataTransfer: DataTransfer
): Promise<FileItemHint[]> {
  const hints: FileItemHint[] = [];

  for (const item of dataTransfer.items ?? []) {
    if (item.kind !== 'file') {
      continue;
    }
    const extended = item as DataTransferItemWithFsHandle;
    if (typeof extended.getAsFileSystemHandle !== 'function') {
      continue;
    }
    try {
      const handle = await extended.getAsFileSystemHandle();
      if (!handle || handle.kind !== 'file') {
        continue;
      }
      const fileHandle = handle as FileSystemFileHandle;
      const name = fileHandle.name?.trim();
      if (name) {
        hints.push(fileNameToHint(name));
      }
    } catch {
      // File System Access API may be unavailable or blocked.
    }
  }

  return hints;
}

export async function classifyPatientAttachmentDragAsync(
  dataTransfer: DataTransfer | null | undefined
): Promise<PatientAttachmentDragClass> {
  if (!dataTransfer) {
    return 'indeterminate';
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      await nextAnimationFrame();
    }
    const dragClass = classifyPatientAttachmentDrag(dataTransfer);
    if (dragClass !== 'indeterminate') {
      return dragClass;
    }
  }

  return aggregateHints(await hintsFromFileSystemHandles(dataTransfer));
}
