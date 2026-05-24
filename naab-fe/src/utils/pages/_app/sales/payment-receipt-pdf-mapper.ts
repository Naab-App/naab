import type { PaymentPDFData } from '@/@types/pages/_app/sales/payment-pdf/payment-pdf';
import type { PreviewPaymentReceiptOptions } from '@/@types/pages/_app/sales/preview-payment';
import { type Locale, getDirection } from '@/integrations/i18n/config';
import { formatInvoiceDisplayId } from '@naab/shared/invoice-display';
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
  const invoice = options.invoice;
  const paymentHint = options.paymentHint;
  const t = ctx.t;
  const selectedPayment = selectInvoicePaymentForReceipt(
    invoice.payments ?? [],
    paymentHint
  );
  const receiptContext = { invoice, selectedPayment, paymentHint };
  const { amountApplied, remainingBalance } =
    resolveReceiptAmounts(receiptContext);
  const paymentDate = resolvePaymentReceiptDate(receiptContext);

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
    patientName: resolveReceiptPatientName(invoice),
    invoiceNumber: formatInvoiceDisplayId(String(invoice.invoiceNumber)),
    paymentMethodLabel: resolveInvoicePaymentMethodLabel(
      selectedPayment?.paymentMethod ?? paymentHint?.paymentMethod,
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
  locale: Locale
): string {
  return buildPdfPreviewCacheKey(locale, {
    invoice: options.invoice,
    paymentHint: options.paymentHint
  });
}
