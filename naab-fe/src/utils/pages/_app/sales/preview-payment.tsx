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
import type {
  InvoiceListItem,
  InvoicePayment
} from '@/lib/convex/data/invoices';
import type { PaymentPDFData } from '@/components/pages/_app/sales/payment-pdf';
import { parseNumeric } from '@/utils/common/currency';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import {
  getCachedPdfActiveClinicSelection,
  getCachedPdfClinicLogo,
  warmPdfActiveClinicSelection,
  warmPdfPreviewBaseResources
} from '@/utils/common/pdf-preview-resources';
import {
  getInvoicePaymentReceiptNumber,
  getInvoicePaymentTimestamp,
  getLatestInvoicePayment,
  isPrintableInvoicePayment
} from '@/utils/pages/_app/sales/invoice-payment-utils';

type PaymentPdfModule =
  typeof import('@/components/pages/_app/sales/payment-pdf');
type ReactPdfRendererModule = typeof import('@react-pdf/renderer');

interface PaymentPdfModules {
  pdf: ReactPdfRendererModule['pdf'];
  PaymentPDF: PaymentPdfModule['PaymentPDF'];
  registerPaymentFonts: PaymentPdfModule['registerPaymentFonts'];
}

let paymentPdfModulesPromise: Promise<PaymentPdfModules> | null = null;
const paymentPdfBlobCache = new Map<string, Promise<Blob>>();

function loadPaymentPdfModules(): Promise<PaymentPdfModules> {
  paymentPdfModulesPromise ??= Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/sales/payment-pdf')
  ])
    .then(([rendererModule, paymentModule]) => ({
      pdf: rendererModule.pdf,
      PaymentPDF: paymentModule.PaymentPDF,
      registerPaymentFonts: paymentModule.registerPaymentFonts
    }))
    .catch((error) => {
      paymentPdfModulesPromise = null;

      throw error;
    });

  return paymentPdfModulesPromise;
}

function getPaymentPreviewCacheKey(
  options: PreviewPaymentReceiptOptions,
  locale: string
): string {
  const activeClinic = getCachedPdfActiveClinicSelection();

  return JSON.stringify({
    locale,
    clinicId: activeClinic?.id ?? null,
    clinicLogo: activeClinic?.logo ?? null,
    invoice: options.invoice,
    paymentHint: options.paymentHint
  });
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

function matchesPaymentHint(
  payment: InvoicePayment,
  paymentHint: PaymentPreviewHint
): boolean {
  const normalizedHintMethod = normalizePaymentMethod(
    paymentHint.paymentMethod
  );
  const paidAtMatches = paymentHint.paidAt
    ? getInvoicePaymentTimestamp(payment) === paymentHint.paidAt.getTime()
    : true;
  const amountMatches =
    typeof paymentHint.amountPaid !== 'number' ||
    Math.abs(parseNumeric(payment.amount) - paymentHint.amountPaid) < 0.001;
  const methodMatches =
    !normalizedHintMethod ||
    normalizePaymentMethod(payment.paymentMethod) === normalizedHintMethod;

  return paidAtMatches && amountMatches && methodMatches;
}

function resolveInvoicePaymentMethodLabel(
  paymentMethod: string | null | undefined,
  t: ReturnType<typeof i18n.getFixedT>
): string {
  const trimmed = paymentMethod?.trim();
  if (!trimmed) {
    return '-';
  }

  const key = `sales.table.paymentHistory.methods.${trimmed}`;
  const label = t(key);

  return label === key ? trimmed : label;
}

function selectPayment(
  payments: InvoicePayment[],
  paymentHint?: PaymentPreviewHint
): InvoicePayment | null {
  const printablePayments = payments.filter(isPrintableInvoicePayment);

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

  return getLatestInvoicePayment(printablePayments);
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
  warmPdfPreviewBaseResources();

  const blob = await getPaymentReceiptPdfBlob(options);
  printPdfBlob(blob);
}

async function buildPaymentReceiptPdfBlob(
  options: PreviewPaymentReceiptOptions
): Promise<Blob> {
  warmPdfPreviewBaseResources();

  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  const [{ pdf, PaymentPDF, registerPaymentFonts }] = await Promise.all([
    loadPaymentPdfModules(),
    ensureLocaleLoaded(locale)
  ]);

  registerPaymentFonts();

  const activeClinic = await warmPdfActiveClinicSelection();
  const effectiveInvoice = options.invoice;
  const t = i18n.getFixedT(locale);
  const direction = getDirection(locale);
  const clinicLogo = getCachedPdfClinicLogo(activeClinic?.logo);
  const patientDetail = null;
  const patientName = resolveReceiptPatientName({
    effectiveInvoice,
    fallbackInvoice: options.invoice,
    patientDetail
  });
  const payments = options.invoice.payments ?? [];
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
    clinicName: activeClinic?.name ?? t('sales.paymentPdf.defaultClinicName'),
    clinicLogo,
    patientName,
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

  return pdf(<PaymentPDF data={paymentPdfData} />).toBlob();
}

function getPaymentReceiptPdfBlob(
  options: PreviewPaymentReceiptOptions
): Promise<Blob> {
  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  const cacheKey = getPaymentPreviewCacheKey(options, locale);
  const cached = paymentPdfBlobCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const promise = buildPaymentReceiptPdfBlob(options).catch((error) => {
    paymentPdfBlobCache.delete(cacheKey);

    throw error;
  });
  paymentPdfBlobCache.set(cacheKey, promise);

  return promise;
}

export function warmPaymentReceiptPreview(
  options: PreviewPaymentReceiptOptions
): void {
  warmPdfPreviewBaseResources();
  void getPaymentReceiptPdfBlob(options).catch(() => undefined);
}

export function warmPaymentReceiptPreviewResources(): void {
  warmPdfPreviewBaseResources();
  void loadPaymentPdfModules()
    .then(({ registerPaymentFonts }) => {
      registerPaymentFonts();
    })
    .catch(() => undefined);
}
