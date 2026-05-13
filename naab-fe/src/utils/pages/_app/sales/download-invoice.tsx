import {
  ensureLocaleLoaded,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import type {
  InvoiceListItem,
  InvoicePayment
} from '@/lib/convex/data/invoices';
import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf/invoice-pdf';
import { parseNumeric } from '@/utils/common/currency';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import {
  getCachedPdfActiveClinicSelection,
  getCachedPdfClinicLogo,
  warmPdfActiveClinicSelection,
  warmPdfPreviewBaseResources
} from '@/utils/common/pdf-preview-resources';
import {
  getInvoiceStatusLabel,
  getLatestInvoicePayment,
  isPrintableInvoicePayment
} from '@/utils/pages/_app/sales/invoice-payment-utils';

type InvoicePdfModule =
  typeof import('@/components/pages/_app/sales/invoice-pdf');
type ReactPdfRendererModule = typeof import('@react-pdf/renderer');

interface InvoicePdfModules {
  pdf: ReactPdfRendererModule['pdf'];
  InvoicePDF: InvoicePdfModule['InvoicePDF'];
  registerInvoiceFonts: InvoicePdfModule['registerInvoiceFonts'];
}

let invoicePdfModulesPromise: Promise<InvoicePdfModules> | null = null;
const invoicePdfBlobCache = new Map<string, Promise<Blob>>();

function loadInvoicePdfModules(): Promise<InvoicePdfModules> {
  invoicePdfModulesPromise ??= Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/sales/invoice-pdf')
  ])
    .then(([rendererModule, invoiceModule]) => ({
      pdf: rendererModule.pdf,
      InvoicePDF: invoiceModule.InvoicePDF,
      registerInvoiceFonts: invoiceModule.registerInvoiceFonts
    }))
    .catch((error) => {
      invoicePdfModulesPromise = null;

      throw error;
    });

  return invoicePdfModulesPromise;
}

function getInvoicePreviewCacheKey(
  invoice: InvoiceListItem,
  locale: string
): string {
  const invoiceRecord = invoice as unknown as Record<string, unknown>;
  const treatments = Array.isArray(invoiceRecord.treatments)
    ? invoiceRecord.treatments
    : [];
  const payments = Array.isArray(invoiceRecord.payments)
    ? invoiceRecord.payments
    : [];
  const activeClinic = getCachedPdfActiveClinicSelection();

  return JSON.stringify({
    locale,
    clinicId: activeClinic?.id ?? null,
    clinicLogo: activeClinic?.logo ?? null,
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    status: invoice.status,
    totalAmount: invoice.totalAmount,
    paidAmount: invoice.paidAmount,
    balance: invoice.balance,
    createdAt: invoice.createdAt,
    updatedAt: invoice.updatedAt,
    dueDate: (invoice as { dueDate?: string | null }).dueDate ?? null,
    patient: invoice.patient,
    billingPatient: invoice.billingPatient,
    familyHeadPatient: invoiceRecord.familyHeadPatient,
    treatments,
    payments
  });
}

function getTrimmedName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function getInvoiceFamilyHeadName(invoice: InvoiceListItem): string | null {
  const invoiceRecord = invoice as unknown as Record<string, unknown>;
  const familyHeadPatient = invoiceRecord.familyHeadPatient as
    | { fullName?: unknown }
    | null
    | undefined;

  return getTrimmedName(familyHeadPatient?.fullName);
}

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';

  return patient.fullName;
}

function getPatientPhone(
  patient: InvoiceListItem['patient'] | null | undefined,
  patientDetail: { phone?: string | null } | null
): string | null {
  if (patientDetail?.phone) {
    return formatIsraelPalestinePhoneForLocalListDisplay(patientDetail.phone);
  }
  const patientRecord = patient as Record<string, unknown> | undefined;
  if (patientRecord?.phone && typeof patientRecord.phone === 'string') {
    return formatIsraelPalestinePhoneForLocalListDisplay(patientRecord.phone);
  }

  return null;
}

export async function downloadInvoice(invoice: InvoiceListItem) {
  warmPdfPreviewBaseResources();

  const blob = await getInvoicePdfBlob(invoice);
  printPdfBlob(blob);
}

async function buildInvoicePdfBlob(invoice: InvoiceListItem): Promise<Blob> {
  warmPdfPreviewBaseResources();

  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  const [{ pdf, InvoicePDF, registerInvoiceFonts }] = await Promise.all([
    loadInvoicePdfModules(),
    ensureLocaleLoaded(locale)
  ]);

  registerInvoiceFonts();

  const activeClinic = await warmPdfActiveClinicSelection();
  const effectiveInvoice = invoice;
  const t = i18n.getFixedT(locale);
  const effectivePatientId = effectiveInvoice.patientId ?? invoice.patientId;
  void effectivePatientId;
  const clinicLogo = getCachedPdfClinicLogo(activeClinic?.logo);
  const patientDetail = null;

  const patientDetailRecord = patientDetail as Record<string, unknown> | null;
  const familyId =
    typeof patientDetailRecord?.familyId === 'string'
      ? patientDetailRecord.familyId
      : null;

  const familyHeadName = familyId ? null : getInvoiceFamilyHeadName(invoice);

  const invoicePatient = effectiveInvoice.patient ?? invoice.patient ?? null;
  const invoicePatientName = getPatientFullName(invoicePatient ?? undefined);
  const billingPatient =
    effectiveInvoice.billingPatient ?? invoice.billingPatient;
  const isBillingToFamilyHeadFromBillingPatient = !!(
    billingPatient?.id &&
    invoicePatient?.id &&
    billingPatient.id !== invoicePatient.id
  );
  const isBillingToFamilyHeadFromFamily =
    !billingPatient?.fullName &&
    !!(familyHeadName && familyHeadName !== invoicePatientName);
  const isBillingToFamilyHead =
    isBillingToFamilyHeadFromBillingPatient || isBillingToFamilyHeadFromFamily;
  const billToName =
    billingPatient?.fullName?.trim() || familyHeadName || invoicePatientName;
  const billToPhone = isBillingToFamilyHead
    ? null
    : getPatientPhone(invoicePatient, patientDetail);

  const subtotal = parseNumeric(
    effectiveInvoice.totalAmount ?? invoice.totalAmount
  );
  const tax = 0;
  const total = subtotal + tax;
  const paidAmount = parseNumeric(
    effectiveInvoice.paidAmount ?? invoice.paidAmount
  );
  interface RawTreatment {
    id: string;
    treatmentName: string;
    toothNumber: number;
    effectivePrice: number | string | null | undefined;
  }
  const effectiveInvoiceRecord = effectiveInvoice as unknown as Record<
    string,
    unknown
  >;
  const invoiceRecord = invoice as unknown as Record<string, unknown>;
  const treatments: InvoiceData['treatments'] = (
    ((effectiveInvoiceRecord.treatments as RawTreatment[]) ?? []).length > 0
      ? (effectiveInvoiceRecord.treatments as RawTreatment[])
      : ((invoiceRecord?.treatments as RawTreatment[]) ?? [])
  ).map((t) => ({
    id: t.id,
    treatmentName: t.treatmentName,
    toothNumber: t.toothNumber,
    effectivePrice: parseNumeric(t.effectivePrice)
  }));

  const effectiveStatus = effectiveInvoice.status ?? invoice.status;
  const statusLabel = getInvoiceStatusLabel(effectiveStatus, t);
  const treatmentCountLabel = t('sales.invoicePdf.treatmentCount', {
    count: treatments.length
  });
  const effectiveDueDate =
    (effectiveInvoice as { dueDate?: string | null }).dueDate ??
    (invoice as { dueDate?: string | null }).dueDate;
  const effectiveCreatedAt = effectiveInvoice.createdAt ?? invoice.createdAt;
  const rawPayments = Array.isArray(effectiveInvoiceRecord.payments)
    ? (effectiveInvoiceRecord.payments as InvoicePayment[])
    : [];
  const payments = rawPayments.filter(isPrintableInvoicePayment);
  const latestPayment = getLatestInvoicePayment(payments);

  const isPaid = effectiveStatus === 'paid';
  const isPartiallyPaid = effectiveStatus === 'partial';
  const invoiceForPdf = {
    ...invoice,
    status: effectiveStatus,
    invoiceNumber: formatInvoiceDisplayId(
      String(effectiveInvoice.invoiceNumber ?? invoice.invoiceNumber)
    ),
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
  const invoiceData: InvoiceData = {
    language: locale,
    labels,
    invoice: invoiceForPdf,
    treatments,
    billToName,
    billToPhone,
    isBillingToFamilyHead,
    clinicName: activeClinic?.name ?? t('sales.invoicePdf.defaultClinicName'),
    clinicLogo,
    treatmentCountLabel,
    subtotal,
    tax,
    total,
    invoiceDate: new Date(effectiveCreatedAt),
    dueDate: effectiveDueDate
      ? new Date(effectiveDueDate as string)
      : undefined,
    isPaid,
    isPartiallyPaid,
    paidAmount,
    statusLabel,
    paymentMethod: latestPayment?.paymentMethod ?? undefined,
    paidAt: latestPayment?.receivedAt
      ? new Date(latestPayment.receivedAt)
      : undefined
  };

  return pdf(<InvoicePDF data={invoiceData} />).toBlob();
}

function getInvoicePdfBlob(invoice: InvoiceListItem): Promise<Blob> {
  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  const cacheKey = getInvoicePreviewCacheKey(invoice, locale);
  const cached = invoicePdfBlobCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const promise = buildInvoicePdfBlob(invoice).catch((error) => {
    invoicePdfBlobCache.delete(cacheKey);

    throw error;
  });
  invoicePdfBlobCache.set(cacheKey, promise);

  return promise;
}

export function warmInvoicePreview(invoice: InvoiceListItem): void {
  warmPdfPreviewBaseResources();
  void getInvoicePdfBlob(invoice).catch(() => undefined);
}

export function warmInvoicePreviewResources(): void {
  warmPdfPreviewBaseResources();
  void loadInvoicePdfModules()
    .then(({ registerInvoiceFonts }) => {
      registerInvoiceFonts();
    })
    .catch(() => undefined);
}
