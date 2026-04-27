import type {
  PaymentPreviewHint,
  PreviewPaymentReceiptOptions
} from '@/@types/pages/_app/sales/preview-payment';
import {
  ensureLocaleLoaded,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { clinicFunctions, getInvoice } from '@/lib/convex/client-functions';
import type {
  InvoiceListItem,
  InvoicePayment
} from '@/lib/convex/data/invoices';
import { toPatientRequestArgs } from '@/lib/convex/data/patients';
import type { PaymentPDFData } from '@/components/pages/_app/sales/payment-pdf';
import { parseNumeric } from '@/utils/common/currency';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import { fetchCachedImageDataUri } from '@/utils/common/remote-assets';

function normalizePaymentMethod(
  value: string | null | undefined
): 'cash' | 'creditCard' | null {
  if (!value) {
    return null;
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  if (normalized === 'cash') {
    return 'cash';
  }

  if (normalized === 'credit_card' || normalized === 'creditcard') {
    return 'creditCard';
  }

  return null;
}

function getPaymentTimestamp(payment: InvoicePayment): number {
  return new Date(payment.receivedAt).getTime();
}

function isPrintablePayment(payment: InvoicePayment): boolean {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

function matchesPaymentHint(
  payment: InvoicePayment,
  paymentHint: PaymentPreviewHint
): boolean {
  const normalizedHintMethod = normalizePaymentMethod(
    paymentHint.paymentMethod
  );
  const paidAtMatches = paymentHint.paidAt
    ? getPaymentTimestamp(payment) === paymentHint.paidAt.getTime()
    : true;
  const amountMatches =
    typeof paymentHint.amountPaid !== 'number' ||
    Math.abs(parseNumeric(payment.amount) - paymentHint.amountPaid) < 0.001;
  const methodMatches =
    !normalizedHintMethod ||
    normalizePaymentMethod(payment.paymentMethod) === normalizedHintMethod;

  return paidAtMatches && amountMatches && methodMatches;
}

function getLatestPayment(payments: InvoicePayment[]): InvoicePayment | null {
  return payments.reduce<InvoicePayment | null>((latest, current) => {
    if (!latest) {
      return current;
    }

    return getPaymentTimestamp(current) > getPaymentTimestamp(latest)
      ? current
      : latest;
  }, null);
}

function selectPayment(
  payments: InvoicePayment[],
  paymentHint?: PaymentPreviewHint
): InvoicePayment | null {
  const printablePayments = payments.filter(isPrintablePayment);

  if (printablePayments.length === 0) {
    return null;
  }

  if (paymentHint?.paymentId) {
    const paymentById = printablePayments.find(
      (payment) => payment.id === paymentHint.paymentId
    );

    if (paymentById) {
      return paymentById;
    }
  }

  const paymentByHint = paymentHint
    ? printablePayments.find((payment) =>
        matchesPaymentHint(payment, paymentHint)
      )
    : null;

  if (paymentByHint) {
    return paymentByHint;
  }

  return getLatestPayment(printablePayments);
}

function getReceiptNumber(payment: InvoicePayment | null): string {
  if (!payment) {
    return '-';
  }

  const paymentWithNumber = payment as InvoicePayment & {
    paymentNumber?: number;
  };

  if (paymentWithNumber.paymentNumber) {
    return `PAYMENT-${paymentWithNumber.paymentNumber}`;
  }

  return payment.reference ?? payment.id;
}

function getStatusLabel(
  status: InvoiceListItem['status'],
  t: (key: string) => string
): string {
  const key = `sales.table.tabs.${status}`;
  const label = t(key);

  return label === key ? status : label;
}

function getTrimmedName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function resolveReceiptPatientName(params: {
  effectiveInvoice: InvoiceListItem;
  fallbackInvoice: InvoiceListItem;
  patientDetail: unknown;
}): string {
  const patientDetailRecord = params.patientDetail as Record<
    string,
    unknown
  > | null;

  return (
    getTrimmedName(patientDetailRecord?.fullName) ??
    getTrimmedName(params.effectiveInvoice.patient?.fullName) ??
    getTrimmedName(params.fallbackInvoice.patient?.fullName) ??
    getTrimmedName(params.effectiveInvoice.billingPatient?.fullName) ??
    getTrimmedName(params.fallbackInvoice.billingPatient?.fullName) ??
    '-'
  );
}

function resolveReceiptAmounts(params: {
  effectiveInvoice: InvoiceListItem;
  selectedPayment: InvoicePayment | null;
  paymentHint?: PaymentPreviewHint;
}): { amountApplied: number; remainingBalance: number } {
  const invoiceTotal = parseNumeric(params.effectiveInvoice.totalAmount);
  const totalPaid = parseNumeric(params.effectiveInvoice.paidAmount);
  const selectedPaymentAmount = params.selectedPayment
    ? parseNumeric(params.selectedPayment.amount)
    : null;
  const amountApplied = Math.max(
    selectedPaymentAmount ?? params.paymentHint?.amountPaid ?? totalPaid,
    0
  );
  const totalPaidAfterPayment =
    params.paymentHint && !params.selectedPayment
      ? totalPaid + amountApplied
      : totalPaid;

  return {
    amountApplied,
    remainingBalance: Math.max(
      invoiceTotal - Math.min(totalPaidAfterPayment, invoiceTotal),
      0
    )
  };
}

function resolvePaymentDate(params: {
  effectiveInvoice: InvoiceListItem;
  selectedPayment: InvoicePayment | null;
  paymentHint?: PaymentPreviewHint;
}): Date {
  if (params.selectedPayment?.receivedAt) {
    return new Date(params.selectedPayment.receivedAt);
  }

  return (
    params.paymentHint?.paidAt ?? new Date(params.effectiveInvoice.updatedAt)
  );
}

export async function previewPaymentReceipt(
  options: PreviewPaymentReceiptOptions
) {
  const [{ pdf }, { PaymentPDF, registerPaymentFonts }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/sales/payment-pdf')
  ]);

  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  const [activeClinic, invoiceDetails] = await Promise.all([
    clinicFunctions.getActiveClinicSelection().catch(() => null),
    getInvoice(options.invoice.id).catch(() => null)
  ]);

  registerPaymentFonts();

  const effectiveInvoice = invoiceDetails ?? options.invoice;
  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  await ensureLocaleLoaded(locale);

  const t = i18n.getFixedT(locale);
  const direction = getDirection(locale);
  const clinicLogo = activeClinic?.logo
    ? await fetchCachedImageDataUri(activeClinic.logo, {
        grayscale: true
      })
    : null;

  const patientDetail = options.invoice.patientId
    ? await convexClient
        .query(
          convexApi.patients.get,
          toPatientRequestArgs(options.invoice.patientId)
        )
        .catch(() => null)
    : null;
  const patientName = resolveReceiptPatientName({
    effectiveInvoice,
    fallbackInvoice: options.invoice,
    patientDetail
  });
  const payments = invoiceDetails?.payments ?? options.invoice.payments ?? [];
  const selectedPayment = selectPayment(payments, options.paymentHint);
  const { amountApplied, remainingBalance } = resolveReceiptAmounts({
    effectiveInvoice,
    selectedPayment,
    paymentHint: options.paymentHint
  });
  const paymentDate = resolvePaymentDate({
    effectiveInvoice,
    selectedPayment,
    paymentHint: options.paymentHint
  });

  const paymentPdfData: PaymentPDFData = {
    language: locale,
    direction,
    labels: {
      patient: t('sales.paymentPdf.patient'),
      paymentInformation: t('sales.paymentPdf.paymentInformation'),
      invoiceNumber: t('sales.paymentPdf.invoiceNumber'),
      receiptNumber: t('sales.paymentPdf.receiptNumber'),
      paymentDate: t('sales.paymentPdf.paymentDate'),
      status: t('sales.paymentPdf.status'),
      summary: t('sales.paymentPdf.summary'),
      amountApplied: t('sales.paymentPdf.amountApplied'),
      remainingBalanceAfterPayment: t(
        'sales.paymentPdf.remainingBalanceAfterPayment'
      ),
      notes: t('sales.paymentPdf.notes')
    },
    clinicName: activeClinic?.name ?? t('sales.paymentPdf.defaultClinicName'),
    clinicLogo,
    patientName,
    invoiceNumber: formatInvoiceDisplayId(
      String(effectiveInvoice.invoiceNumber)
    ),
    receiptNumber: getReceiptNumber(selectedPayment),
    paymentDate,
    invoiceStatusLabel: getStatusLabel(effectiveInvoice.status, t),
    amountApplied,
    remainingBalance,
    notes: selectedPayment?.notes
  };

  const blob = await pdf(<PaymentPDF data={paymentPdfData} />).toBlob();
  printPdfBlob(blob);
}
