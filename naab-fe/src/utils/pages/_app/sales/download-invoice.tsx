import { InvoicePDF } from '@/components/pages/_app/sales/invoice-pdf';
import {
  createPdfBlobCache,
  printCachedPdfDocument
} from '@/utils/common/pdf-document-pipeline';
import { renderPdfBlob } from '@/utils/common/render-pdf-blob';
import {
  getInvoicePreviewCacheKey,
  mapInvoiceToPdfData
} from '@/utils/pages/_app/sales/invoice-pdf-mapper';
import type { InvoicePrintSource } from '@/utils/pages/_app/sales/invoice-print-types';

const getInvoicePdfBlob = createPdfBlobCache<InvoicePrintSource>(
  getInvoicePreviewCacheKey
);

export async function downloadInvoice(invoice: InvoicePrintSource) {
  await printCachedPdfDocument(
    (args) =>
      getInvoicePdfBlob(args, (ctx, innerArgs) =>
        renderPdfBlob(
          <InvoicePDF data={mapInvoiceToPdfData(ctx, innerArgs)} />
        )
      ),
    invoice
  );
}
