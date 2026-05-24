import type { InvoicePrintSource } from '@/utils/pages/_app/sales/invoice-print-types';
import { createPdfLazyAction } from '@/utils/common/pdf-lazy-action';

export const downloadInvoiceOnDemand = createPdfLazyAction<InvoicePrintSource>(
  () =>
    import('@/utils/pages/_app/sales/download-invoice').then(
      (module) => module.downloadInvoice
    )
);
