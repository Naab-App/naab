import { api } from '@/api';
import type { InvoiceListItem, InvoicePayment } from '@/api/invoices/types';
import { appEnv } from '@/config/env';

import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf';

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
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
        // fallback to current origin below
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
        // try next fetch strategy
      }
    }
  } catch {
    // keep original URL as fallback below
  }

  return normalizedUrl;
}

export async function downloadInvoice(invoice: InvoiceListItem) {
  const [
    { pdf },
    { InvoicePDF, registerInvoiceFonts },
    activeClinic,
    invoiceDetails
  ] = await Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/sales/invoice-pdf'),
    api.clinics.functions.getActiveClinic().catch(() => null),
    api.invoices.functions.getInvoice(invoice.id).catch(() => null)
  ]);
  registerInvoiceFonts();
  const clinicLogo = activeClinic?.logo
    ? await fetchImageAsDataUri(activeClinic.logo)
    : null;
  const patientName = getPatientFullName(invoice.patient);
  const effectiveInvoice = invoiceDetails ?? invoice;
  const subtotal = effectiveInvoice.totalAmount ?? invoice.totalAmount;
  const tax = 0;
  const total = subtotal + tax;
  const paidAmount = effectiveInvoice.paidAmount ?? invoice.paidAmount ?? 0;
  const remainingAmount = Math.max(
    effectiveInvoice.balance ?? invoice.balance ?? total - paidAmount,
    0
  );
  const appointments = invoiceDetails?.appointments ?? [];
  const splitAmount =
    appointments.length > 0 ? subtotal / appointments.length : subtotal;
  const roundedSplit = Number(splitAmount.toFixed(2));
  const roundedTotal = roundedSplit * (appointments.length || 1);
  const roundingDiff = Number((subtotal - roundedTotal).toFixed(2));
  const billItems: InvoiceData['billItems'] =
    appointments.length > 0
      ? appointments.map((appointment, index) => ({
          id: appointment.id,
          name: appointment.title ?? `Appointment ${index + 1}`,
          count: 1,
          amount:
            index === appointments.length - 1
              ? Number((roundedSplit + roundingDiff).toFixed(2))
              : roundedSplit,
          icon: ''
        }))
      : [
          {
            id: invoice.id,
            name: invoice.title || 'Invoice',
            count: 1,
            amount: subtotal,
            icon: ''
          }
        ];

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
    totalAmount: subtotal,
    paidAmount,
    balance: remainingAmount,
    dueDate: effectiveDueDate ?? null
  };
  const invoiceData: InvoiceData = {
    invoice: invoiceForPdf,
    billItems,
    patientName,
    patientAddress: '-',
    clinicName: activeClinic?.name ?? 'Dental Clinic',
    clinicLogo,
    clinicAddress: '-',
    clinicPhone: '-',
    clinicEmail: '-',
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
