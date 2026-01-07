import { getActiveClinicFn } from '@/api/clinics';
import type { InvoiceListItem } from '@/api/invoices/types';
import type { InvoiceData } from '@/components/pages/_app/sales/invoice-pdf';
import type { BillItem } from '@/hooks/pages/_app/sales/payment-dialog';

const MOCK_BILL_ITEMS: BillItem[] = [
  { id: '1', name: 'Dental Cleaning', count: 1, amount: 150.0, icon: 'treatment' },
  { id: '2', name: 'X-Ray Examination', count: 2, amount: 100.0, icon: 'component' },
  { id: '3', name: 'Fluoride Treatment', count: 1, amount: 80.0, icon: 'medicine' }
];

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
}

export async function downloadInvoice(invoice: InvoiceListItem): Promise<void> {
  // Dynamically import heavy PDF dependencies (~500KB) and fetch clinic data
  const [{ pdf }, { InvoicePDF }, activeClinic] = await Promise.all([
    import('@react-pdf/renderer'),
    import('@/components/pages/_app/sales/invoice-pdf'),
    getActiveClinicFn().catch(() => null)
  ]);

  const patientName = getPatientFullName(invoice.patient);
  const patientAddress = 'N/A';

  const billItems: BillItem[] = MOCK_BILL_ITEMS.map((item, index) => ({
    ...item,
    amount:
      (invoice.totalAmount / 3) * (index === 0 ? 1.2 : index === 1 ? 1.0 : 0.8)
  }));

  const subtotal = billItems.reduce((sum, item) => sum + item.amount, 0);
  const tax = 0;
  const total = subtotal + tax;

  const isPaid = invoice.status === 'paid';
  const isPartiallyPaid = invoice.status === 'partial';

  const invoiceData: InvoiceData = {
    invoice,
    billItems,
    patientName,
    patientAddress,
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
