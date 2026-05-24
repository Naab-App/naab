import type { InvoiceListItem } from '@/lib/convex/data/invoices';

export function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';

  return patient.fullName;
}

export function getInvoiceDentistName(invoice: InvoiceListItem): string {
  const dentistName =
    invoice.dentistName?.trim() ||
    invoice.visitDetails?.dentistName?.trim() ||
    invoice.visit?.dentistName?.trim();

  return dentistName || '-';
}

export function isNewInvoice(createdAt: string): boolean {
  const createdDate = new Date(createdAt);
  const now = new Date();
  const diffInHours =
    (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60);

  return diffInHours < 24;
}

export function invoiceHasOrderItemsForPreview(invoice: InvoiceListItem): boolean {
  return (
    invoice.hasTreatments === true ||
    (invoice.treatmentCount ?? 0) > 0 ||
    (invoice.treatments?.length ?? 0) > 0
  );
}
