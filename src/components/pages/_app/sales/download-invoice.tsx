import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';

import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf';

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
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
  const appointments = invoiceDetails?.appointments ?? [];
  const subtotal = invoice.totalAmount;
  const tax = 0;
  const total = subtotal + tax;

  const effectiveStatus = invoiceDetails?.status ?? invoice.status;
  const effectivePaidAmount = invoiceDetails?.paidAmount ?? invoice.paidAmount;
  const effectiveDueDate = invoiceDetails?.dueDate ?? invoice.dueDate;

  const isPaid = effectiveStatus === 'paid';
  const isPartiallyPaid = effectiveStatus === 'partial';
  const invoiceData: InvoiceData = {
    invoice,
    appointments,
    patientName,
    clinicName: activeClinic?.name ?? 'Dental Clinic',
    subtotal,
    tax,
    total,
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
