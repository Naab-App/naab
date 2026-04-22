import { api } from '@/api';
import type { InvoiceListItem, InvoicePayment } from '@/api/invoices/types';
import {
  ensureLocaleLoaded,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/lib/common/normalize-israel-palestine-phone';
import type { QueryClient } from '@tanstack/react-query';
import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf/invoice-pdf';
import { parseNumeric } from '@/utils/common/currency';
import { printPdfBlob } from '@/utils/common/pdf-preview';
import { fetchCachedImageDataUri } from '@/utils/common/remote-assets';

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

type Translate = (
  key: string,
  options?: Record<string, number | string>
) => string;

function getStatusLabel(
  status: InvoiceListItem['status'],
  t: Translate
): string {
  const key = `sales.table.tabs.${status}`;
  const label = t(key);

  return label === key ? status : label;
}

function isPrintablePayment(payment: InvoicePayment): boolean {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

export async function downloadInvoice(
  invoice: InvoiceListItem,
  queryClient?: QueryClient
) {
  const [{ pdf }, { InvoicePDF, registerInvoiceFonts }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/sales/invoice-pdf')
  ]);

  const clinicOpts = api.clinics.queryOptions.active();
  const invoiceOpts = api.invoices.queryOptions.detail(invoice.id);

  const [activeClinic, invoiceDetails] = await Promise.all([
    queryClient
      ? queryClient.fetchQuery(clinicOpts).catch(() => null)
      : api.clinics.functions.getActiveClinic().catch(() => null),
    queryClient
      ? queryClient.fetchQuery(invoiceOpts).catch(() => null)
      : api.invoices.functions.getInvoice(invoice.id).catch(() => null)
  ]);
  registerInvoiceFonts();

  const effectiveInvoice = invoiceDetails ?? invoice;
  const locale = resolveLocale(i18n.resolvedLanguage ?? i18n.language);
  await ensureLocaleLoaded(locale);

  const t = i18n.getFixedT(locale);
  const effectivePatientId = effectiveInvoice.patientId ?? invoice.patientId;

  const [clinicLogo, patientDetail] = await Promise.all([
    activeClinic?.logo
      ? fetchCachedImageDataUri(activeClinic.logo, {
          queryClient,
          grayscale: true
        })
      : Promise.resolve(null),
    effectivePatientId
      ? queryClient
        ? queryClient
            .fetchQuery(api.patients.queryOptions.detail(effectivePatientId))
            .catch(() => null)
        : api.patients.functions
            .getPatient(effectivePatientId)
            .catch(() => null)
      : Promise.resolve(null)
  ]);

  const patientDetailRecord = patientDetail as Record<string, unknown> | null;
  const familyId =
    typeof patientDetailRecord?.familyId === 'string'
      ? patientDetailRecord.familyId
      : null;

  let familyHeadName: string | null = null;
  if (familyId) {
    try {
      const familyDetail = queryClient
        ? await queryClient.fetchQuery(
            api.families.queryOptions.detail(familyId)
          )
        : await api.families.functions.getFamily(familyId);
      if (familyDetail.headPatientName) {
        familyHeadName = familyDetail.headPatientName;
      }
    } catch {
      void 0;
    }
  }

  const invoicePatient = effectiveInvoice.patient ?? invoice.patient ?? null;
  const invoicePatientName = getPatientFullName(invoicePatient ?? undefined);
  const billingPatient =
    effectiveInvoice.billingPatient ?? invoice.billingPatient;
  const isBillingToFamilyHeadFromBillingPatient = Boolean(
    billingPatient?.id &&
    invoicePatient?.id &&
    billingPatient.id !== invoicePatient.id
  );
  const isBillingToFamilyHeadFromFamily =
    !billingPatient?.fullName &&
    Boolean(familyHeadName && familyHeadName !== invoicePatientName);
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
  const detailRecord = invoiceDetails as Record<string, unknown> | null;
  const invoiceRecord = invoice as unknown as Record<string, unknown>;
  const treatments: InvoiceData['treatments'] = (
    ((detailRecord?.treatments as RawTreatment[]) ?? []).length > 0
      ? (detailRecord?.treatments as RawTreatment[])
      : ((invoiceRecord?.treatments as RawTreatment[]) ?? [])
  ).map((t) => ({
    id: t.id,
    treatmentName: t.treatmentName,
    toothNumber: t.toothNumber,
    effectivePrice: parseNumeric(t.effectivePrice)
  }));

  const effectiveStatus = effectiveInvoice.status ?? invoice.status;
  const statusLabel = getStatusLabel(effectiveStatus, t);
  const treatmentCountLabel = t('sales.invoicePdf.treatmentCount', {
    count: treatments.length
  });
  const effectiveDueDate = effectiveInvoice.dueDate ?? invoice.dueDate;
  const effectiveCreatedAt = effectiveInvoice.createdAt ?? invoice.createdAt;
  const payments = invoiceDetails?.payments?.filter(isPrintablePayment) ?? [];
  const latestPayment = payments.reduce<InvoicePayment | null>(
    (latest, current) => {
      if (!latest) return current;

      return new Date(current.receivedAt).getTime() >
        new Date(latest.receivedAt).getTime()
        ? current
        : latest;
    },
    null
  );

  const isPaid = effectiveStatus === 'paid';
  const isPartiallyPaid = effectiveStatus === 'partial';
  const invoiceForPdf: InvoiceListItem = {
    ...invoice,
    status: effectiveStatus,
    totalAmount: String(subtotal),
    paidAmount: String(paidAmount),
    dueDate: effectiveDueDate ?? null
  };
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
  const blob = await pdf(<InvoicePDF data={invoiceData} />).toBlob();
  printPdfBlob(blob);
}
