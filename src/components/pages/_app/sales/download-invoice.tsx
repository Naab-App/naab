import { getActiveClinicFn } from '@/api/clinics';
import { getInvoiceFn } from '@/api/invoices/requests';
import type { InvoiceListItem } from '@/api/invoices/types';

import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf';

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
}

export async function downloadInvoice(invoice: InvoiceListItem): Promise<void> {
  const [
    { pdf },
    { InvoicePDF, registerInvoiceFonts },
    activeClinic,
    invoiceDetails
  ] = await Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/sales/invoice-pdf'),
    getActiveClinicFn().catch(() => null),
    getInvoiceFn(invoice.id).catch(() => null)
  ]);
  registerInvoiceFonts();
  const patientName = getPatientFullName(invoice.patient);
  const appointments = invoiceDetails?.appointments ?? [];
  const subtotal = invoice.totalAmount;
  const tax = 0;
  const total = subtotal + tax;
  const isPaid = invoice.status === 'paid';
  const isPartiallyPaid = invoice.status === 'partial';
  const invoiceData: InvoiceData = {
    invoice,
    appointments,
    patientName,
    clinicName: activeClinic?.name ?? 'Dental Clinic',
    subtotal,
    tax,
    total,
    invoiceDate: new Date(invoice.createdAt),
    dueDate: invoice.dueDate ? new Date(invoice.dueDate as string) : undefined,
    isPaid,
    isPartiallyPaid,
    paidAmount: invoice.paidAmount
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
