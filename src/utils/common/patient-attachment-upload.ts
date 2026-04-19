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

interface DragDropItemWithEntry {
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

export type PatientAttachmentDragClass =
  | 'has_allowed'
  | 'only_disallowed'
  | 'indeterminate';

type FileItemHint = 'allowed' | 'disallowed' | 'unknown';

function extensionToHint(ext: string): FileItemHint {
  if (!ext) {
    return 'unknown';
  }
  if (ext === 'pdf' || IMAGE_EXTENSIONS.has(ext)) {
    return 'allowed';
  }

  return 'disallowed';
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
        const withoutScheme = t.replace(/^file:\/\//i, '');
        const path = decodeURIComponent(withoutScheme);
        const name = path.split(/[/\\]/).pop() ?? '';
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
    return isPatientAttachmentFile(asFile) ? 'allowed' : 'disallowed';
  }

  const mozItem = item as { mozGetAsFile?: (name: string) => File | null };
  const mozFile = mozItem.mozGetAsFile?.('file');
  if (mozFile) {
    return isPatientAttachmentFile(mozFile) ? 'allowed' : 'disallowed';
  }

  const entry = item.webkitGetAsEntry();
  if (entry?.isDirectory) {
    return 'unknown';
  }
  if (entry?.isFile) {
    const fromName = entry.name?.trim();
    const fromPath = entry.fullPath
      ? entry.fullPath.split(/[/\\]/).filter(Boolean).pop()
      : '';
    const fileName = fromName || fromPath || '';
    if (fileName) {
      return isPatientAttachmentFile(new File([], fileName, { type: '' }))
        ? 'allowed'
        : 'disallowed';
    }
  }

  return 'unknown';
}

type DataTransferItemWithFsHandle = DataTransferItem & {
  getAsFileSystemHandle?: () => Promise<FileSystemHandle | null>;
};

function aggregateHints(hints: FileItemHint[]): PatientAttachmentDragClass {
  if (hints.length === 0) {
    return 'indeterminate';
  }
  if (hints.some((h) => h === 'allowed')) {
    return 'has_allowed';
  }
  if (hints.some((h) => h === 'disallowed')) {
    return 'only_disallowed';
  }

  return 'indeterminate';
}

export function classifyPatientAttachmentDrag(
  dataTransfer: DataTransfer | null | undefined
): PatientAttachmentDragClass {
  if (!dataTransfer) {
    return 'indeterminate';
  }

  const hints: FileItemHint[] = [];

  for (const ext of collectExtensionsFromDataTransferSniff(dataTransfer)) {
    hints.push(extensionToHint(ext));
  }

  const files = Array.from(dataTransfer.files ?? []);
  if (files.length > 0) {
    for (const file of files) {
      hints.push(isPatientAttachmentFile(file) ? 'allowed' : 'disallowed');
    }
  } else {
    const items = dataTransfer.items;
    if (items?.length) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item?.kind === 'file') {
          hints.push(classifyDataTransferFileItem(item));
        }
      }
    }
  }

  return aggregateHints(hints);
}

async function nextAnimationFrame(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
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
      hints.push(
        isPatientAttachmentFile(new File([], name, { type: '' }))
          ? 'allowed'
          : 'disallowed'
      );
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

  const immediate = classifyPatientAttachmentDrag(dataTransfer);
  if (immediate !== 'indeterminate') {
    return immediate;
  }

  await nextAnimationFrame();
  const afterFrame = classifyPatientAttachmentDrag(dataTransfer);
  if (afterFrame !== 'indeterminate') {
    return afterFrame;
  }

  await nextAnimationFrame();
  const afterSecondFrame = classifyPatientAttachmentDrag(dataTransfer);
  if (afterSecondFrame !== 'indeterminate') {
    return afterSecondFrame;
  }

  const handleHints = await hintsFromFileSystemHandles(dataTransfer);

  return aggregateHints(handleHints);
}
