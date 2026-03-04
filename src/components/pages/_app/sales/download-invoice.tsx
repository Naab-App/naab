import { api } from '@/api';
import type { InvoiceListItem, InvoicePayment } from '@/api/invoices/types';
import { appEnv } from '@/config/env';
import type { QueryClient } from '@tanstack/react-query';
import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf/invoice-pdf';
import { parseNumeric } from '@/utils/common/currency';

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';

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

function normalizeClinicLogoUrl(url: string): string {
  const trimmedUrl = url.trim();
  if (!trimmedUrl) {
    return '';
  }

  if (trimmedUrl.startsWith('data:') || trimmedUrl.startsWith('blob:')) {
    return trimmedUrl;
  }

  try {
    return new URL(trimmedUrl).toString();
  } catch {
    const apiBaseUrl = appEnv.VITE_API_BASE_URL;

    if (apiBaseUrl) {
      try {
        return new URL(trimmedUrl, apiBaseUrl).toString();
      } catch {
        void 0;
      }
    }

    if (typeof window !== 'undefined') {
      try {
        return new URL(trimmedUrl, window.location.origin).toString();
      } catch {
        return trimmedUrl;
      }
    }

    return trimmedUrl;
  }
}

async function convertBlobToDataUri(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function convertBlobToGrayscaleDataUri(
  blob: Blob
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return convertBlobToDataUri(blob);
  }

  const imageUrl = URL.createObjectURL(blob);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Failed to load image'));
      element.src = imageUrl;
    });

    const width = Math.max(1, image.naturalWidth || image.width || 1);
    const height = Math.max(1, image.naturalHeight || image.height || 1);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      return convertBlobToDataUri(blob);
    }

    context.drawImage(image, 0, 0, width, height);

    const imageData = context.getImageData(0, 0, width, height);
    const { data } = imageData;

    for (let index = 0; index < data.length; index += 4) {
      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];
      const grayscale = Math.round(red * 0.299 + green * 0.587 + blue * 0.114);

      data[index] = grayscale;
      data[index + 1] = grayscale;
      data[index + 2] = grayscale;
    }

    context.putImageData(imageData, 0, 0);

    return canvas.toDataURL(blob.type || 'image/png');
  } catch {
    return convertBlobToDataUri(blob);
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  const normalizedUrl = normalizeClinicLogoUrl(url);

  if (!normalizedUrl) {
    return null;
  }

  const fetchers = [
    () => fetch(normalizedUrl),
    () => fetch(normalizedUrl, { credentials: 'include' })
  ];

  try {
    for (const fetchLogo of fetchers) {
      try {
        const response = await fetchLogo();
        if (!response.ok) {
          continue;
        }

        const blob = await response.blob();
        const dataUri = await convertBlobToGrayscaleDataUri(blob);

        if (dataUri) {
          return dataUri;
        }
      } catch {
        void 0;
      }
    }
  } catch {
    void 0;
  }

  return normalizedUrl;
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
  const visitId = effectiveInvoice.visitId ?? invoice.visitId;

  const [clinicLogo, patientDetail, visitDetail] = await Promise.all([
    activeClinic?.logo
      ? fetchImageAsDataUri(activeClinic.logo)
      : Promise.resolve(null),
    invoice.patientId
      ? queryClient
        ? queryClient
            .fetchQuery(api.patients.queryOptions.detail(invoice.patientId))
            .catch(() => null)
        : api.patients.functions.getPatient(invoice.patientId).catch(() => null)
      : Promise.resolve(null),
    visitId
      ? queryClient
        ? queryClient
            .fetchQuery(api.visits.queryOptions.detail(visitId))
            .catch(() => null)
        : api.visits.functions.getVisit(visitId).catch(() => null)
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

  const patientName = familyHeadName ?? getPatientFullName(invoice.patient);
  const patientPhone = getPatientPhone(invoice.patient, patientDetail);

  const dentistNames: string[] = [];
  if (visitDetail?.dentistName) {
    dentistNames.push(visitDetail.dentistName);
  }

  const subtotal = parseNumeric(
    effectiveInvoice.totalAmount ?? invoice.totalAmount
  );
  const tax = 0;
  const total = subtotal + tax;
  const paidAmount = parseNumeric(
    effectiveInvoice.paidAmount ?? invoice.paidAmount
  );
  const remainingAmount = Math.max(
    parseNumeric(
      effectiveInvoice.balance ?? invoice.balance ?? total - paidAmount
    ),
    0
  );
  interface RawTreatment {
    id: string;
    treatmentName: string;
    toothNumber: number;
    effectivePrice: number | string | null | undefined;
  }
  const detailRecord = invoiceDetails as Record<string, unknown> | null;
  const invoiceRecord = invoice as Record<string, unknown>;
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
  const effectiveDueDate = effectiveInvoice.dueDate ?? invoice.dueDate;
  const effectiveCreatedAt = effectiveInvoice.createdAt ?? invoice.createdAt;
  const payments = invoiceDetails?.payments ?? [];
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
    balance: String(remainingAmount),
    dueDate: effectiveDueDate ?? null
  };
  const invoiceData: InvoiceData = {
    invoice: invoiceForPdf,
    treatments,
    patientName,
    patientPhone,
    clinicName: activeClinic?.name ?? 'Dental Clinic',
    clinicLogo,
    dentistNames,
    subtotal,
    tax,
    total,
    remainingAmount,
    invoiceDate: new Date(effectiveCreatedAt),
    dueDate: effectiveDueDate
      ? new Date(effectiveDueDate as string)
      : undefined,
    isPaid,
    isPartiallyPaid,
    paidAmount,
    paymentMethod: latestPayment?.paymentMethod ?? undefined,
    paidAt: latestPayment?.receivedAt
      ? new Date(latestPayment.receivedAt)
      : undefined
  };
  const blob = await pdf(<InvoicePDF data={invoiceData} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Invoice_${invoice.invoiceNumber}_${new Date().toISOString().split('T')[0]}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
