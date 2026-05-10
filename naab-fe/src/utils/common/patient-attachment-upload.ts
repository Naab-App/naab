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

export { PATIENT_ATTACHMENT_ACCEPTED_FILE_TYPES } from '@/constants/common/patient-attachment-upload';

function getFileExtension(fileName: string): string {
  const normalizedFileName = fileName.trim().toLowerCase();
  const lastDotIndex = normalizedFileName.lastIndexOf('.');

  return lastDotIndex < 0 ? '' : normalizedFileName.slice(lastDotIndex + 1);
}

function isDirectoryItem(item: DataTransferItem): boolean {
  const entry = (item as DragDropItemWithEntry).webkitGetAsEntry?.();

  return entry?.isDirectory === true;
}

export function isPatientAttachmentFile(file: File): boolean {
  const mimeType = file.type.trim().toLowerCase();
  const extension = getFileExtension(file.name);

  return (
    mimeType.startsWith('image/') ||
    mimeType === PDF_MIME_TYPE ||
    extension === 'pdf' ||
    IMAGE_EXTENSIONS.has(extension)
  );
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

function extensionToHint(ext: string): FileItemHint {
  if (!ext) {
    return 'unknown';
  }

  return ext === 'pdf' || IMAGE_EXTENSIONS.has(ext) ? 'allowed' : 'disallowed';
}

function fileNameToHint(name: string): FileItemHint {
  const extension = getFileExtension(name);

  return extension ? extensionToHint(extension) : 'disallowed';
}

function fileToHint(file: File): FileItemHint {
  return isPatientAttachmentFile(file) ? 'allowed' : 'disallowed';
}

function collectExtensionsFromDataTransferSniff(
  dataTransfer: DataTransfer | null | undefined
): string[] {
  const dt = dataTransfer;
  if (!dt?.types?.length) {
    return [];
  }

  const exts: string[] = [];
  const types = Array.from(dt.types);

  for (const mimeType of types) {
    if (mimeType !== 'text/uri-list' && mimeType !== 'text/plain') {
      continue;
    }
    try {
      const raw = dt.getData(mimeType);
      if (!raw?.trim()) {
        continue;
      }
      for (const line of raw.split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('#')) {
          continue;
        }
        const name =
          decodeURIComponent(t.replace(/^file:\/\//i, ''))
            .split(/[/\\]/)
            .pop() ?? '';
        const ext = getFileExtension(name);
        if (ext) {
          exts.push(ext);
        }
      }
    } catch {
      void 0;
    }
  }

  return exts;
}

function classifyDataTransferFileItem(item: DataTransferItem): FileItemHint {
  if (item.kind !== 'file') {
    return 'unknown';
  }

  const mime = item.type.trim().toLowerCase();
  if (mime && mime !== 'application/octet-stream') {
    if (mime === PDF_MIME_TYPE || mime.startsWith('image/')) {
      return 'allowed';
    }

    return 'disallowed';
  }

  const asFile = item.getAsFile();
  if (asFile) {
    return fileToHint(asFile);
  }

  const mozItem = item as { mozGetAsFile?: (name: string) => File | null };
  const mozFile = mozItem.mozGetAsFile?.('file');
  if (mozFile) {
    return fileToHint(mozFile);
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

  const hints =
    collectExtensionsFromDataTransferSniff(dataTransfer).map(extensionToHint);

  const files = Array.from(dataTransfer.files ?? []);
  if (files.length > 0) {
    hints.push(...files.map(fileToHint));
  } else {
    hints.push(
      ...Array.from(dataTransfer.items ?? [])
        .filter((item) => item.kind === 'file')
        .map(classifyDataTransferFileItem)
    );
  }

  return aggregateHints(hints);
}

async function nextAnimationFrame(): Promise<void> {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

async function hintsFromFileSystemHandles(
  dataTransfer: DataTransfer
): Promise<FileItemHint[]> {
  const hints: FileItemHint[] = [];
  const items = dataTransfer.items;
  if (!items?.length) {
    return hints;
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item?.kind !== 'file') {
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
      if (!name) {
        continue;
      }
      hints.push(fileNameToHint(name));
    } catch {
      void 0;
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
    if (attempt > 0) await nextAnimationFrame();

    const dragClass = classifyPatientAttachmentDrag(dataTransfer);
    if (dragClass !== 'indeterminate') {
      return dragClass;
    }
  }

  const handleHints = await hintsFromFileSystemHandles(dataTransfer);

  return aggregateHints(handleHints);
}
