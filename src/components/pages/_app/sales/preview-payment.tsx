import { api } from '@/lib/app-data';
import type { InvoiceListItem, InvoicePayment } from '@/lib/domain-types/invoices';
import {
  ensureLocaleLoaded,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import type { QueryClient } from '@/lib/react-query-compat';
import type { PaymentPDFData } from '@/components/pages/_app/sales/payment-pdf';
import { parseNumeric } from '@/utils/common/currency';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import { fetchCachedImageDataUri } from '@/utils/common/remote-assets';

interface PaymentPreviewHint {
  paymentId?: string;
  paidAt?: Date;
  amountPaid?: number;
  amountReceived?: number;
  changeMoney?: number;
  paymentMethod?: string | null;
}

interface PreviewPaymentReceiptOptions {
  invoice: InvoiceListItem;
  queryClient?: QueryClient;
  paymentHint?: PaymentPreviewHint;
}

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

function isPrintablePayment(payment: InvoicePayment): boolean {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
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
    const matchedById = printablePayments.find(
      (payment) => payment.id === paymentHint.paymentId
    );

    if (matchedById) {
      return matchedById;
    }
  }

  if (paymentHint) {
    const matchedByMeta = printablePayments.find((payment) => {
      const paidAtMatches = paymentHint.paidAt
        ? new Date(payment.receivedAt).getTime() ===
          paymentHint.paidAt.getTime()
        : true;
      const amountMatches =
        typeof paymentHint.amountPaid === 'number'
          ? Math.abs(parseNumeric(payment.amount) - paymentHint.amountPaid) <
            0.001
          : true;
      const normalizedHintMethod = normalizePaymentMethod(
        paymentHint.paymentMethod
      );
      const methodMatches = normalizedHintMethod
        ? normalizePaymentMethod(payment.paymentMethod) === normalizedHintMethod
        : true;

      return paidAtMatches && amountMatches && methodMatches;
    });

    if (matchedByMeta) {
      return matchedByMeta;
    }
  }

  return printablePayments.reduce<InvoicePayment | null>((latest, current) => {
    if (!latest) {
      return current;
    }

    return new Date(current.receivedAt).getTime() >
      new Date(latest.receivedAt).getTime()
      ? current
      : latest;
  }, null);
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

export async function previewPaymentReceipt(
  options: PreviewPaymentReceiptOptions
) {
  const [{ pdf }, { PaymentPDF, registerPaymentFonts }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/sales/payment-pdf')
  ]);

  const clinicOpts = api.clinics.queryOptions.active();
  const invoiceOpts = api.invoices.queryOptions.detail(options.invoice.id);

  const [activeClinic, invoiceDetails] = await Promise.all([
    options.queryClient
      ? options.queryClient.fetchQuery(clinicOpts).catch(() => null)
      : api.clinics.functions.getActiveClinic().catch(() => null),
    options.queryClient
      ? options.queryClient.fetchQuery(invoiceOpts).catch(() => null)
      : api.invoices.functions.getInvoice(options.invoice.id).catch(() => null)
  ]);

  registerPaymentFonts();

  const effectiveInvoice = invoiceDetails ?? options.invoice;
  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  await ensureLocaleLoaded(locale);

  const t = i18n.getFixedT(locale);
  const direction = getDirection(locale);
  const clinicLogo = activeClinic?.logo
    ? await fetchCachedImageDataUri(activeClinic.logo, {
        queryClient: options.queryClient,
        grayscale: true
      })
    : null;

  const patientDetail = options.invoice.patientId
    ? options.queryClient
      ? await options.queryClient
          .fetchQuery(
            api.patients.queryOptions.detail(options.invoice.patientId)
          )
          .catch(() => null)
      : await api.patients.functions
          .getPatient(options.invoice.patientId)
          .catch(() => null)
    : null;
  const patientName = resolveReceiptPatientName({
    effectiveInvoice,
    fallbackInvoice: options.invoice,
    patientDetail
  });
  const payments = invoiceDetails?.payments ?? options.invoice.payments ?? [];
  const selectedPayment = selectPayment(payments, options.paymentHint);
  const invoiceTotal = parseNumeric(effectiveInvoice.totalAmount);
  const totalPaid = parseNumeric(effectiveInvoice.paidAmount);
  const selectedPaymentAmount = selectedPayment
    ? parseNumeric(selectedPayment.amount)
    : null;
  const amountApplied = Math.max(
    selectedPaymentAmount ?? options.paymentHint?.amountPaid ?? totalPaid,
    0
  );
  const totalPaidAfterPayment =
    options.paymentHint && !selectedPayment
      ? totalPaid + amountApplied
      : totalPaid;
  const remainingBalance = Math.max(
    invoiceTotal - Math.min(totalPaidAfterPayment, invoiceTotal),
    0
  );
  const paymentDate = selectedPayment?.receivedAt
    ? new Date(selectedPayment.receivedAt)
    : (options.paymentHint?.paidAt ?? new Date(effectiveInvoice.updatedAt));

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
    invoiceNumber: effectiveInvoice.invoiceNumber,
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
