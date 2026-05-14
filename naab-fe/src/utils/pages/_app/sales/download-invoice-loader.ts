export type DownloadInvoiceArgs = Parameters<
  typeof import('@/utils/pages/_app/sales/download-invoice').downloadInvoice
>[0];

export async function downloadInvoiceOnDemand(args: DownloadInvoiceArgs) {
  const { downloadInvoice } =
    await import('@/utils/pages/_app/sales/download-invoice');

  return downloadInvoice(args);
}
