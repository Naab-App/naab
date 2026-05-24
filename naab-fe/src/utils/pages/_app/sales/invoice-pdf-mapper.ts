import type { InvoiceData } from '@/@types/pages/_app/sales/invoice-pdf/invoice-pdf';
import type { Locale } from '@/integrations/i18n/config';
import { parseNumeric } from '@/utils/common/currency';
import { formatInvoiceDisplayId } from '@naab/shared/invoice-display';
import {
  type PdfRenderContext,
  buildPdfPreviewCacheKey
} from '@/utils/common/pdf-document-pipeline';
import {
  getInvoiceStatusLabel,
  getLatestInvoicePayment,
  isPrintableInvoicePayment
} from '@/utils/pages/_app/sales/invoice-payment-utils';
import { resolveInvoiceBillToDetails } from '@/utils/pages/_app/sales/invoice-print-patient';
import type {
  InvoicePrintSource,
  InvoicePrintTreatmentRow
} from '@/utils/pages/_app/sales/invoice-print-types';

function mapInvoiceTreatments(
  invoice: InvoicePrintSource
): InvoiceData['treatments'] {
  const treatments: InvoicePrintTreatmentRow[] = invoice.treatments ?? [];

  return treatments.map((treatment) => ({
    id: treatment.id,
    treatmentName: treatment.treatmentName,
    toothNumber: treatment.toothNumber,
    effectivePrice: parseNumeric(treatment.effectivePrice)
  }));
}

export function mapInvoiceToPdfData(
  ctx: PdfRenderContext,
  invoice: InvoicePrintSource
): InvoiceData {
  const t = ctx.t;
  const { billToName, billToPhone, isBillingToFamilyHead } =
    resolveInvoiceBillToDetails(invoice);
  const subtotal = parseNumeric(invoice.totalAmount);
  const tax = 0;
  const paidAmount = parseNumeric(invoice.paidAmount);
  const treatments = mapInvoiceTreatments(invoice);
  const dueDate = getInvoiceDueDate(invoice);
  const status = invoice.status;
  const payments = (invoice.payments ?? []).filter(isPrintableInvoicePayment);
  const latestPayment = getLatestInvoicePayment(payments);

  return {
    language: ctx.locale,
    labels: {
      issueDate: t('sales.invoicePdf.issueDate'),
      invoiceNumber: t('sales.invoicePdf.invoiceNo'),
      billTo: t('sales.invoicePdf.billTo'),
      familyHeadBadge: t('sales.invoicePdf.familyHeadBadge'),
      treatmentInformation: t('sales.invoicePdf.treatmentInformation'),
      status: t('sales.invoicePdf.status'),
      treatment: t('sales.invoicePdf.treatment'),
      price: t('sales.invoicePdf.price'),
      noTreatmentsOnPlan: t('sales.invoicePdf.noTreatmentsOnPlan'),
      subtotal: t('sales.invoicePdf.subtotal'),
      tax: t('sales.invoicePdf.tax'),
      paid: t('sales.invoicePdf.paid'),
      total: t('sales.invoicePdf.total')
    },
    invoice: {
      invoiceNumber: formatInvoiceDisplayId(String(invoice.invoiceNumber))
    },
    treatments,
    billToName,
    billToPhone,
    isBillingToFamilyHead,
    clinicName: ctx.clinic?.name ?? t('sales.invoicePdf.defaultClinicName'),
    clinicLogo: ctx.clinicLogo,
    treatmentCountLabel: t('sales.invoicePdf.treatmentCount', {
      count: treatments.length
    }),
    subtotal,
    tax,
    total: subtotal + tax,
    invoiceDate: new Date(invoice.createdAt),
    isPaid: status === 'paid',
    isPartiallyPaid: status === 'partial',
    paidAmount,
    statusLabel: getInvoiceStatusLabel(status, t),
    paymentMethod: latestPayment?.paymentMethod ?? undefined,
    paidAt: latestPayment?.receivedAt
      ? new Date(latestPayment.receivedAt)
      : undefined
  };
}

export function getInvoicePreviewCacheKey(
  invoice: InvoicePrintSource,
  locale: Locale
): string {
  return buildPdfPreviewCacheKey(locale, {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    status: invoice.status,
    totalAmount: invoice.totalAmount,
    paidAmount: invoice.paidAmount,
    balance: invoice.balance,
    createdAt: invoice.createdAt,
    updatedAt: invoice.updatedAt,
    patient: invoice.patient,
    billingPatient: invoice.billingPatient,
    familyHeadPatient: invoice.familyHeadPatient,
    treatments: invoice.treatments ?? [],
    payments: invoice.payments ?? []
  });
}
