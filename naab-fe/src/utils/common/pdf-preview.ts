import { fetchCachedRemoteAssetBlob } from '@/utils/common/remote-assets';

const PDF_MIME_TYPE = 'application/pdf';
const OBJECT_URL_REVOKE_DELAY_MS = 60_000;
const PRINT_IFRAME_ID = 'pdf-print-preview-iframe';

let printIframe: HTMLIFrameElement | null = null;

function getOrCreatePrintIframe(): HTMLIFrameElement {
  if (printIframe) {
    return printIframe;
  }

  printIframe = document.createElement('iframe');
  printIframe.id = PRINT_IFRAME_ID;
  printIframe.style.position = 'fixed';
  printIframe.style.right = '0';
  printIframe.style.bottom = '0';
  printIframe.style.width = '0';
  printIframe.style.height = '0';
  printIframe.style.border = 'none';
  printIframe.style.overflow = 'hidden';
  document.body.appendChild(printIframe);

  return printIframe;
}

export function printPdfBlob(blob: Blob) {
  if (typeof window === 'undefined') {
    return;
  }

  const pdfBlob =
    blob.type === PDF_MIME_TYPE ? blob : new Blob([blob], { type: PDF_MIME_TYPE });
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
  window.setTimeout(
    () => URL.revokeObjectURL(objectUrl),
    OBJECT_URL_REVOKE_DELAY_MS
  );
}

export async function printPdfFromUrl(url: string): Promise<void> {
  printPdfBlob(await fetchCachedRemoteAssetBlob(url));
}

export function isPdfFile(fileName: string, mimeType?: string | null): boolean {
  if (mimeType?.toLowerCase().includes('pdf')) {
    return true;
  }

  return fileName.trim().toLowerCase().endsWith('.pdf');
}
