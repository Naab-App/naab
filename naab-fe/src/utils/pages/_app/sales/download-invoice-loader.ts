import { createPdfLazyAction } from '@/utils/common/pdf-lazy-action';

type DownloadInvoiceArgs = Parameters<
  typeof import('@/utils/pages/_app/sales/download-invoice').downloadInvoice
>[0];

export const downloadInvoiceOnDemand =
  createPdfLazyAction<DownloadInvoiceArgs>(() =>
    import('@/utils/pages/_app/sales/download-invoice').then((module) => ({
      run: module.downloadInvoice
    }))
  );
