import type { PreviewPaymentReceiptOptions } from '@/@types/pages/_app/sales/preview-payment';
import { PaymentPDF } from '@/components/pages/_app/sales/payment-pdf';
import {
  createPdfBlobCache,
  printCachedPdfDocument
} from '@/utils/common/pdf-document-pipeline';
import { renderPdfBlob } from '@/utils/common/render-pdf-blob';
import {
  getPaymentReceiptPreviewCacheKey,
  mapPaymentReceiptToPdfData
} from '@/utils/pages/_app/sales/payment-receipt-pdf-mapper';

const getPaymentReceiptPdfBlob =
  createPdfBlobCache<PreviewPaymentReceiptOptions>(
    getPaymentReceiptPreviewCacheKey
  );

export async function previewPaymentReceipt(
  options: PreviewPaymentReceiptOptions
) {
  await printCachedPdfDocument(
    (args) =>
      getPaymentReceiptPdfBlob(args, (ctx, innerArgs) =>
        renderPdfBlob(
          <PaymentPDF data={mapPaymentReceiptToPdfData(ctx, innerArgs)} />
        )
      ),
    options
  );
}
