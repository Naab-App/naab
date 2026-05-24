import type { PreviewPaymentReceiptOptions } from '@/@types/pages/_app/sales/preview-payment';
import { createPdfLazyAction } from '@/utils/common/pdf-lazy-action';

export const previewPaymentReceiptOnDemand =
  createPdfLazyAction<PreviewPaymentReceiptOptions>(() =>
    import('@/utils/pages/_app/sales/preview-payment').then(
      (module) => module.previewPaymentReceipt
    )
  );
