import { InvoicePDF } from '@/components/pages/_app/sales/invoice-pdf/invoice-pdf';
import {
  createPdfBlobCache,
  printCachedPdfDocument,
  renderPdfBlob
} from '@/utils/common/pdf-document-pipeline';
import {
  getInvoicePreviewCacheKey,
  mapInvoiceToPdfData
} from '@/utils/pages/_app/sales/invoice-pdf-mapper';
import type { InvoicePrintSource } from '@/utils/pages/_app/sales/invoice-print-types';

const getInvoicePdfBlob = createPdfBlobCache<InvoicePrintSource>(
  getInvoicePreviewCacheKey,
  (ctx, innerArgs) =>
    renderPdfBlob(<InvoicePDF data={mapInvoiceToPdfData(ctx, innerArgs)} />)
);

export async function downloadInvoice(invoice: InvoicePrintSource) {
  await printCachedPdfDocument(getInvoicePdfBlob, invoice);
}
