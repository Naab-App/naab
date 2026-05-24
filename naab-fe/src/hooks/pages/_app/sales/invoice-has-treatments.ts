import type { InvoiceListItem } from '@/lib/convex/data/invoices';

export function invoiceHasTreatments(invoice: InvoiceListItem): boolean {
  const invoiceRecord = invoice as InvoiceListItem & {
    hasTreatments?: boolean;
    treatmentCount?: number;
  };

  return (
    invoiceRecord.hasTreatments === true ||
    (invoiceRecord.treatmentCount ?? 0) > 0 ||
    (invoice.treatments?.length ?? 0) > 0
  );
}
