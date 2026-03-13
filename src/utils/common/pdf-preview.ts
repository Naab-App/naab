import { fetchCachedRemoteAssetBlob } from '@/utils/common/remote-assets';

const PDF_MIME_TYPE = 'application/pdf';
const PREVIEW_WINDOW_FEATURES = 'noopener,noreferrer';
const OBJECT_URL_REVOKE_DELAY_MS = 60_000;

function toPdfBlob(blob: Blob): Blob {
  if (blob.type === PDF_MIME_TYPE) {
    return blob;
  }

  return new Blob([blob], { type: PDF_MIME_TYPE });
}

function scheduleObjectUrlCleanup(objectUrl: string) {
  if (typeof window === 'undefined') {
    return;
  }

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, OBJECT_URL_REVOKE_DELAY_MS);
}

function navigateToPreviewUrl(
  objectUrl: string,
  previewWindow?: Window | null
) {
  if (typeof window === 'undefined') {
    return;
  }

  if (previewWindow && !previewWindow.closed) {
    previewWindow.location.replace(objectUrl);
    previewWindow.focus();

    return;
  }

  window.open(objectUrl, '_blank', PREVIEW_WINDOW_FEATURES);
}

export function openPdfPreviewWindow(): Window | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.open('', '_blank', PREVIEW_WINDOW_FEATURES);
}

export function previewPdfBlobInNewTab(
  blob: Blob,
  previewWindow?: Window | null
) {
  if (typeof window === 'undefined') {
    return;
  }

  const pdfBlob = toPdfBlob(blob);
  const objectUrl = URL.createObjectURL(pdfBlob);
  navigateToPreviewUrl(objectUrl, previewWindow);
  scheduleObjectUrlCleanup(objectUrl);
}

export async function previewPdfUrlInNewTab(
  url: string,
  previewWindow?: Window | null
): Promise<void> {
  try {
    const blob = await fetchCachedRemoteAssetBlob(url);
    previewPdfBlobInNewTab(blob, previewWindow);
  } catch (error) {
    if (previewWindow && !previewWindow.closed) {
      previewWindow.close();
    }

    throw error;
  }
}

export function isPdfFile(fileName: string, mimeType?: string | null): boolean {
  const normalizedFileName = fileName.trim().toLowerCase();
  const normalizedMimeType = mimeType?.toLowerCase() ?? '';

  return (
    normalizedMimeType.includes('pdf') || normalizedFileName.endsWith('.pdf')
  );
}
