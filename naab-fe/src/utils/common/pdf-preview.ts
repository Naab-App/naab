import { fetchCachedRemoteAssetBlob } from '@/utils/common/remote-assets';

const PDF_MIME_TYPE = 'application/pdf';
const OBJECT_URL_REVOKE_DELAY_MS = 60_000;
const PRINT_IFRAME_ID = 'pdf-print-preview-iframe';
const PDF_FONT_ASSET_URLS = [
  '/fonts/Tajawal-Regular.woff',
  '/fonts/Tajawal-Medium.woff',
  '/fonts/Tajawal-Bold.woff'
] as const;

let pdfFontAssetsWarmPromise: Promise<void> | null = null;

function toPdfBlob(blob: Blob): Blob {
  if (blob.type === PDF_MIME_TYPE) {
    return blob;
  }

  return new Blob([blob], { type: PDF_MIME_TYPE });
}

function getOrCreatePrintIframe(): HTMLIFrameElement {
  const existing = document.getElementById(
    PRINT_IFRAME_ID
  ) as HTMLIFrameElement | null;

  if (existing) {
    return existing;
  }

  const iframe = document.createElement('iframe');
  iframe.id = PRINT_IFRAME_ID;
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  iframe.style.overflow = 'hidden';
  document.body.appendChild(iframe);

  return iframe;
}

function scheduleObjectUrlCleanup(objectUrl: string) {
  if (typeof window === 'undefined') {
    return;
  }

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, OBJECT_URL_REVOKE_DELAY_MS);
}

export function printPdfBlob(blob: Blob) {
  if (typeof window === 'undefined') {
    return;
  }

  const pdfBlob = toPdfBlob(blob);
  const objectUrl = URL.createObjectURL(pdfBlob);
  const iframe = getOrCreatePrintIframe();

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.open(objectUrl, '_blank')?.print();
    }
  };

  iframe.src = objectUrl;
  scheduleObjectUrlCleanup(objectUrl);
}

export function warmPdfFontAssets(): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return Promise.resolve();
  }

  pdfFontAssetsWarmPromise ??= Promise.all(
    PDF_FONT_ASSET_URLS.map((url) =>
      fetch(url, { cache: 'force-cache' }).catch(() => null)
    )
  ).then(() => undefined);

  return pdfFontAssetsWarmPromise;
}

export function warmPdfPreviewInfrastructure(): void {
  if (typeof window === 'undefined') {
    return;
  }

  getOrCreatePrintIframe();
  void warmPdfFontAssets();
}

export async function printPdfFromUrl(url: string): Promise<void> {
  const blob = await fetchCachedRemoteAssetBlob(url);
  printPdfBlob(blob);
}

export function isPdfFile(fileName: string, mimeType?: string | null): boolean {
  const normalizedFileName = fileName.trim().toLowerCase();
  const normalizedMimeType = mimeType?.toLowerCase() ?? '';

  return (
    normalizedMimeType.includes('pdf') || normalizedFileName.endsWith('.pdf')
  );
}
