import type { PreviewPaymentReceiptOptions } from '@/@types/pages/_app/sales/preview-payment';
import { PaymentPDF } from '@/components/pages/_app/sales/payment-pdf';
import {
  createPdfBlobCache,
  printCachedPdfDocument,
  renderPdfBlob
} from '@/utils/common/pdf-document-pipeline';
import {
  getPaymentReceiptPreviewCacheKey,
  mapPaymentReceiptToPdfData
} from '@/utils/pages/_app/sales/payment-receipt-pdf-mapper';

const getPaymentReceiptPdfBlob = createPdfBlobCache<PreviewPaymentReceiptOptions>(
  getPaymentReceiptPreviewCacheKey,
  (ctx, innerArgs) =>
    renderPdfBlob(
      <PaymentPDF data={mapPaymentReceiptToPdfData(ctx, innerArgs)} />
    )
);

export async function previewPaymentReceipt(
  options: PreviewPaymentReceiptOptions
) {
  await printCachedPdfDocument(getPaymentReceiptPdfBlob, options);
}
