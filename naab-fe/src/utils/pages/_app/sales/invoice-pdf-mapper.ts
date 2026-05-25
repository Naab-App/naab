import type { InvoiceData } from '@/@types/pages/_app/sales/invoice-pdf/invoice-pdf';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { parseNumeric } from '@/utils/common/currency';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';
import {
  type PdfRenderContext,
  buildPdfPreviewCacheKey
} from '@/utils/common/pdf-document-pipeline';
import { formatTreatmentPlacementLabel } from '@/utils/common/treatment-placement-label';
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
import { getInvoiceDueDate } from '@/utils/pages/_app/sales/invoice-print-types';

function mapInvoiceTreatments(
  ctx: PdfRenderContext,
  invoice: InvoicePrintSource
): InvoiceData['treatments'] {
  const treatments = (invoice.treatments ?? []) as InvoicePrintTreatmentRow[];

  return treatments.map((treatment) => ({
    id: treatment.id,
    treatmentName: treatment.treatmentName,
    toothNumber: treatment.toothNumber,
    effectivePrice: parseNumeric(treatment.effectivePrice),
    placementLabel: formatTreatmentPlacementLabel(ctx.t, {
      scope: treatment.scope,
      toothNumber: treatment.toothNumber,
      toothNumbers: treatment.toothNumbers ?? [treatment.toothNumber],
      placements: treatment.placements
    })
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
  const total = subtotal + tax;
  const paidAmount = parseNumeric(invoice.paidAmount);
  const treatments = mapInvoiceTreatments(ctx, invoice);
  const effectiveStatus = invoice.status;
  const statusLabel = getInvoiceStatusLabel(effectiveStatus, t);
  const treatmentCountLabel = t('sales.invoicePdf.treatmentCount', {
    count: treatments.length
  });
  const effectiveDueDate = getInvoiceDueDate(invoice);
  const payments = (invoice.payments ?? []).filter(isPrintableInvoicePayment);
  const latestPayment = getLatestInvoicePayment(payments);
  const isPaid = effectiveStatus === 'paid';
  const isPartiallyPaid = effectiveStatus === 'partial';
  const invoiceForPdf = {
    ...invoice,
    status: effectiveStatus,
    invoiceNumber: formatInvoiceDisplayId(String(invoice.invoiceNumber)),
    totalAmount: String(subtotal),
    paidAmount: String(paidAmount),
    dueDate: effectiveDueDate ?? null
  } as unknown as InvoiceListItem;
  const labels: InvoiceData['labels'] = {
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
  };

  return {
    language: ctx.locale,
    labels,
    invoice: invoiceForPdf,
    treatments,
    billToName,
    billToPhone,
    isBillingToFamilyHead,
    clinicName: ctx.clinic?.name ?? t('sales.invoicePdf.defaultClinicName'),
    clinicLogo: ctx.clinicLogo,
    treatmentCountLabel,
    subtotal,
    tax,
    total,
    invoiceDate: new Date(invoice.createdAt),
    dueDate: effectiveDueDate ? new Date(effectiveDueDate) : undefined,
    isPaid,
    isPartiallyPaid,
    paidAmount,
    statusLabel,
    paymentMethod: latestPayment?.paymentMethod ?? undefined,
    paidAt: latestPayment?.receivedAt
      ? new Date(latestPayment.receivedAt)
      : undefined
  };
}

export function getInvoicePreviewCacheKey(
  invoice: InvoicePrintSource,
  locale: string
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
    dueDate: getInvoiceDueDate(invoice) ?? null,
    patient: invoice.patient,
    billingPatient: invoice.billingPatient,
    familyHeadPatient: invoice.familyHeadPatient,
    treatments: invoice.treatments ?? [],
    payments: invoice.payments ?? []
  });
}
