import { createPdfLazyAction } from '@/utils/common/pdf-lazy-action';

type PreviewPaymentReceiptArgs = Parameters<
  typeof import('@/utils/pages/_app/sales/preview-payment').previewPaymentReceipt
>[0];

export const previewPaymentReceiptOnDemand =
  createPdfLazyAction<PreviewPaymentReceiptArgs>(() =>
    import('@/utils/pages/_app/sales/preview-payment').then((module) => ({
      run: module.previewPaymentReceipt
    }))
  );
