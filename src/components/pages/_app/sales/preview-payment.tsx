import { api } from '@/api';
import type { InvoiceListItem, InvoicePayment } from '@/api/invoices/types';
import {
  ensureLocaleLoaded,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import type { QueryClient } from '@tanstack/react-query';
import type { PaymentPDFData } from '@/components/pages/_app/sales/payment-pdf';
import { parseNumeric } from '@/utils/common/currency';
import {
  openPdfPreviewWindow,
  previewPdfBlobInNewTab
} from '@/utils/common/pdf-preview';
import { fetchCachedImageDataUri } from '@/utils/common/remote-assets';

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) {
    return '-';
  }

  return patient.fullName;
}

function getPatientPhone(
  patient: InvoiceListItem['patient'],
  patientDetail: { phone?: string | null } | null
): string | null {
  if (patientDetail?.phone) {
    return patientDetail.phone;
  }

  const patientRecord = patient as Record<string, unknown> | undefined;
  if (patientRecord?.phone && typeof patientRecord.phone === 'string') {
    return patientRecord.phone;
  }

  return null;
}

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

function selectPayment(
  payments: InvoicePayment[],
  paymentHint?: PaymentPreviewHint
): InvoicePayment | null {
  if (payments.length === 0) {
    return null;
  }

  if (paymentHint?.paymentId) {
    const matchedById = payments.find(
      (payment) => payment.id === paymentHint.paymentId
    );

    if (matchedById) {
      return matchedById;
    }
  }

  if (paymentHint) {
    const matchedByMeta = payments.find((payment) => {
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

  return payments.reduce<InvoicePayment | null>((latest, current) => {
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

function getPaymentMethodLabel(
  paymentMethod: string | null | undefined,
  t: (key: string) => string
): string {
  const normalizedMethod = normalizePaymentMethod(paymentMethod);

  if (normalizedMethod === 'cash') {
    return t('sales.paymentDialog.paymentMethods.cash');
  }

  if (normalizedMethod === 'creditCard') {
    return t('sales.paymentDialog.paymentMethods.creditCard');
  }

  if (paymentMethod?.trim()) {
    return paymentMethod;
  }

  return t('sales.paymentPdf.paymentMethods.unknown');
}

export async function previewPaymentReceipt(
  options: PreviewPaymentReceiptOptions
) {
  const previewWindow = openPdfPreviewWindow();

  try {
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
        : api.invoices.functions
            .getInvoice(options.invoice.id)
            .catch(() => null)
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

    const patientDetailRecord = patientDetail as Record<string, unknown> | null;
    const familyId =
      typeof patientDetailRecord?.familyId === 'string'
        ? patientDetailRecord.familyId
        : null;

    let familyHeadName: string | null = null;
    if (familyId) {
      try {
        const familyDetail = options.queryClient
          ? await options.queryClient.fetchQuery(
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

    const patientName =
      familyHeadName ?? getPatientFullName(options.invoice.patient);
    const patientPhone = getPatientPhone(
      options.invoice.patient,
      patientDetail
    );
    const payments = invoiceDetails?.payments ?? options.invoice.payments ?? [];
    const selectedPayment = selectPayment(payments, options.paymentHint);
    const invoiceTotal = parseNumeric(effectiveInvoice.totalAmount);
    const totalPaid = parseNumeric(effectiveInvoice.paidAmount);
    const remainingBalance = Math.max(
      parseNumeric(effectiveInvoice.balance ?? invoiceTotal - totalPaid),
      0
    );
    const amountApplied = Math.max(
      selectedPayment
        ? parseNumeric(selectedPayment.amount)
        : (options.paymentHint?.amountPaid ?? totalPaid),
      0
    );
    const balanceBeforePayment = Math.max(
      Math.min(invoiceTotal, remainingBalance + amountApplied),
      0
    );
    const paymentDate = selectedPayment?.receivedAt
      ? new Date(selectedPayment.receivedAt)
      : (options.paymentHint?.paidAt ?? new Date(effectiveInvoice.updatedAt));

    const paymentPdfData: PaymentPDFData = {
      language: locale,
      direction,
      labels: {
        documentType: t('sales.paymentPdf.documentType'),
        title: t('sales.paymentPdf.title'),
        patient: t('sales.paymentPdf.patient'),
        patientPhone: t('sales.paymentPdf.patientPhone'),
        paymentInformation: t('sales.paymentPdf.paymentInformation'),
        invoiceNumber: t('sales.paymentPdf.invoiceNumber'),
        receiptNumber: t('sales.paymentPdf.receiptNumber'),
        paymentDate: t('sales.paymentPdf.paymentDate'),
        paymentMethod: t('sales.paymentPdf.paymentMethod'),
        status: t('sales.paymentPdf.status'),
        summary: t('sales.paymentPdf.summary'),
        invoiceTotal: t('sales.paymentPdf.invoiceTotal'),
        balanceBeforePayment: t('sales.paymentPdf.balanceBeforePayment'),
        amountApplied: t('sales.paymentPdf.amountApplied'),
        amountReceived: t('sales.paymentPdf.amountReceived'),
        change: t('sales.paymentPdf.change'),
        totalPaid: t('sales.paymentPdf.totalPaid'),
        remainingBalance: t('sales.paymentPdf.remainingBalance'),
        notes: t('sales.paymentPdf.notes')
      },
      clinicName: activeClinic?.name ?? t('sales.paymentPdf.defaultClinicName'),
      clinicLogo,
      patientName,
      patientPhone,
      invoiceNumber: effectiveInvoice.invoiceNumber,
      receiptNumber: getReceiptNumber(selectedPayment),
      paymentDate,
      paymentMethodLabel: getPaymentMethodLabel(
        selectedPayment?.paymentMethod ?? options.paymentHint?.paymentMethod,
        t
      ),
      invoiceStatusLabel: getStatusLabel(effectiveInvoice.status, t),
      invoiceTotal,
      balanceBeforePayment,
      amountApplied,
      amountReceived: options.paymentHint?.amountReceived,
      changeAmount: options.paymentHint?.changeMoney,
      totalPaid,
      remainingBalance,
      notes: selectedPayment?.notes
    };

    const blob = await pdf(<PaymentPDF data={paymentPdfData} />).toBlob();
    previewPdfBlobInNewTab(blob, previewWindow);
  } catch (error) {
    if (previewWindow && !previewWindow.closed) {
      previewWindow.close();
    }

    throw error;
  }
}
