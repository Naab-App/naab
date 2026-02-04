import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';

import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf';

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
}

function formatInvoiceCurrency(amount: number): string {
  return amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' ILS';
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
  const patientName = getPatientFullName(invoice.patient);
  const subtotal = invoice.totalAmount;
  const tax = 0;
  const total = subtotal + tax;
  const formattedSubtotal = formatInvoiceCurrency(subtotal);
  const formattedTotal = formatInvoiceCurrency(total);
  const summaryValueWidth = Math.max(
    measureTextWidth(formattedSubtotal, 10, 400),
    measureTextWidth(formattedTotal, 18, 700)
  );
  const appointments = invoiceDetails?.appointments ?? [];
  const splitAmount =
    appointments.length > 0 ? subtotal / appointments.length : subtotal;
  const billItems: InvoiceData['billItems'] =
    appointments.length > 0
      ? appointments.map((appointment, index) => ({
        id: appointment.id,
        name: appointment.title ?? `Appointment ${index + 1}`,
        count: 1,
        amount: Number(splitAmount.toFixed(2)),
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

  const effectiveStatus = invoiceDetails?.status ?? invoice.status;
  const effectivePaidAmount = invoiceDetails?.paidAmount ?? invoice.paidAmount;
  const effectiveDueDate = invoiceDetails?.dueDate ?? invoice.dueDate;

  const isPaid = effectiveStatus === 'paid';
  const isPartiallyPaid = effectiveStatus === 'partial';
  const invoiceData: InvoiceData = {
    invoice,
    billItems,
    patientName,
    patientAddress: '-',
    clinicName: activeClinic?.name ?? 'Dental Clinic',
    clinicAddress: '-',
    clinicPhone: '-',
    clinicEmail: '-',
    subtotal,
    tax,
    total,
    summaryValueWidth,
    invoiceDate: new Date(invoice.createdAt),
    dueDate: effectiveDueDate
      ? new Date(effectiveDueDate as string)
      : undefined,
    isPaid,
    isPartiallyPaid,
    paidAmount: effectivePaidAmount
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
