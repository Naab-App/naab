export type PreviewPaymentReceiptArgs = Parameters<
  typeof import('@/utils/pages/_app/sales/preview-payment').previewPaymentReceipt
>[0];

export async function previewPaymentReceiptOnDemand(
  args: PreviewPaymentReceiptArgs
) {
  const { previewPaymentReceipt } =
    await import('@/utils/pages/_app/sales/preview-payment');

  return previewPaymentReceipt(args);
}
