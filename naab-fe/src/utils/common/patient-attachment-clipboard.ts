const PASTED_IMAGE_EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  'image/apng': 'apng',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/svg+xml': 'svg',
  'image/tiff': 'tif',
  'image/webp': 'webp'
};

const PASTED_IMAGE_EXTENSIONS = new Set([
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

function isClipboardImageFile(file: File): boolean {
  const mimeType = file.type.trim().toLowerCase();

  return (
    mimeType.startsWith('image/') ||
    PASTED_IMAGE_EXTENSIONS.has(getFileExtension(file.name))
  );
}

export function getClipboardImageFiles(
  clipboardData: DataTransfer | null | undefined
): File[] {
  const itemFiles = Array.from(clipboardData?.items ?? [])
    .filter((item) => item.kind === 'file')
    .map((item) => item.getAsFile())
    .filter((file): file is File => !!file && isClipboardImageFile(file));

  if (itemFiles.length > 0) {
    return itemFiles;
  }

  return Array.from(clipboardData?.files ?? []).filter(isClipboardImageFile);
}

export function getPastedImageFileName(file: File, index: number): string {
  const currentName = file.name.trim();
  if (currentName) {
    return currentName;
  }

  const contentType = file.type.trim().toLowerCase();
  const extension = PASTED_IMAGE_EXTENSION_BY_MIME_TYPE[contentType] ?? 'png';
  const timestamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const suffix = index === 0 ? '' : `-${index + 1}`;

  return `pasted-image-${timestamp}${suffix}.${extension}`;
}

export function clearBodyPointerEventsWhenNoOverlay(): void {
  if (typeof document === 'undefined') {
    return;
  }

  const hasOpenOverlay = !!document.querySelector(
    '[data-slot="dialog-overlay"][data-state="open"], [data-slot="drawer-overlay"][data-state="open"], [data-slot="steps-dialog-overlay"][data-state="open"]'
  );

  if (!hasOpenOverlay && document.body.style.pointerEvents === 'none') {
    document.body.style.pointerEvents = '';
  }
}
