import { api } from '@/api';
import type { InvoiceListItem, InvoicePayment } from '@/api/invoices/types';

import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf';
import { formatCurrency } from '@/utils/common';

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
}

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function measureTextWidth(text: string, fontSize: number, fontWeight: number): number {
  const element = document.createElement('span');
  element.textContent = text;
  element.style.position = 'absolute';
  element.style.visibility = 'hidden';
  element.style.whiteSpace = 'nowrap';
  element.style.fontFamily = 'Tajawal, sans-serif';
  element.style.fontSize = `${fontSize}px`;
  element.style.fontWeight = `${fontWeight}`;
  const container = document.body || document.documentElement;
  container.appendChild(element);
  const width = element.getBoundingClientRect().width;
  container.removeChild(element);
  return Math.ceil(width);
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
  const formattedSubtotal = formatCurrency(subtotal);
  const formattedPaid = formatCurrency(paidAmount);
  const formattedRemaining = formatCurrency(remainingAmount);
  const formattedTotal = formatCurrency(total);
  const summaryValueWidth = Math.max(
    measureTextWidth(formattedSubtotal, 10, 400),
    measureTextWidth(formattedPaid, 10, 400),
    measureTextWidth(formattedRemaining, 10, 400),
    measureTextWidth(formattedTotal, 18, 700)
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
  const latestPayment = payments.reduce<InvoicePayment | null>((latest, current) => {
    if (!latest) return current;
    return new Date(current.receivedAt).getTime() >
      new Date(latest.receivedAt).getTime()
      ? current
      : latest;
  }, null);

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
    summaryValueWidth,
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
