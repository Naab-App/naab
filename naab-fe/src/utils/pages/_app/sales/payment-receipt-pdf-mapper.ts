import type { PaymentPDFData } from '@/@types/pages/_app/sales/payment-pdf/payment-pdf';
import type { PreviewPaymentReceiptOptions } from '@/@types/pages/_app/sales/preview-payment';
import { getDirection } from '@/integrations/i18n/config';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';
import {
  type PdfRenderContext,
  buildPdfPreviewCacheKey
} from '@/utils/common/pdf-document-pipeline';
import {
  getInvoicePaymentReceiptNumber,
  resolveInvoicePaymentMethodLabel,
  resolvePaymentReceiptDate,
  resolveReceiptAmounts,
  selectInvoicePaymentForReceipt
} from '@/utils/pages/_app/sales/invoice-payment-utils';
import { resolveReceiptPatientName } from '@/utils/pages/_app/sales/invoice-print-patient';

export function mapPaymentReceiptToPdfData(
  ctx: PdfRenderContext,
  options: PreviewPaymentReceiptOptions
): PaymentPDFData {
  const effectiveInvoice = options.invoice;
  const t = ctx.t;
  const payments = options.invoice.payments ?? [];
  const selectedPayment = selectInvoicePaymentForReceipt(
    payments,
    options.paymentHint
  );
  const { amountApplied, remainingBalance } = resolveReceiptAmounts({
    invoice: effectiveInvoice,
    selectedPayment,
    paymentHint: options.paymentHint
  });
  const paymentDate = resolvePaymentReceiptDate({
    invoice: effectiveInvoice,
    selectedPayment,
    paymentHint: options.paymentHint
  });

  return {
    language: ctx.locale,
    direction: getDirection(ctx.locale),
    labels: {
      patient: t('sales.paymentPdf.patient'),
      paymentInformation: t('sales.paymentPdf.paymentInformation'),
      invoiceNumber: t('sales.paymentPdf.invoiceNumber'),
      paymentMethod: t('sales.paymentPdf.paymentMethod'),
      receiptNumber: t('sales.paymentPdf.receiptNumber'),
      paymentDate: t('sales.paymentPdf.paymentDate'),
      summary: t('sales.paymentPdf.summary'),
      amountApplied: t('sales.paymentPdf.amountApplied'),
      remainingBalanceAfterPayment: t(
        'sales.paymentPdf.remainingBalanceAfterPayment'
      ),
      notes: t('sales.paymentPdf.notes')
    },
    clinicName: ctx.clinic?.name ?? t('sales.paymentPdf.defaultClinicName'),
    clinicLogo: ctx.clinicLogo,
    patientName: resolveReceiptPatientName(effectiveInvoice),
    invoiceNumber: formatInvoiceDisplayId(
      String(effectiveInvoice.invoiceNumber)
    ),
    paymentMethodLabel: resolveInvoicePaymentMethodLabel(
      selectedPayment?.paymentMethod ?? options.paymentHint?.paymentMethod,
      t
    ),
    receiptNumber: getInvoicePaymentReceiptNumber(selectedPayment),
    paymentDate,
    amountApplied,
    remainingBalance,
    notes: selectedPayment?.notes
  };
}

export function getPaymentReceiptPreviewCacheKey(
  options: PreviewPaymentReceiptOptions,
  locale: string
): string {
  return buildPdfPreviewCacheKey(locale, {
    invoice: options.invoice,
    paymentHint: options.paymentHint
  });
}
