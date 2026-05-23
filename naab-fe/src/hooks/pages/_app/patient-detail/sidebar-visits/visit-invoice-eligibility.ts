import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';

export function canPayVisitInvoice(visit: {
  invoiceId?: string | null;
  invoiceStatus?: string | null;
  id: string;
}): boolean {
  return (
    !!visit.invoiceId &&
    visit.invoiceStatus !== 'paid' &&
    !isOptimisticInvoiceId(visit.invoiceId) &&
    !visit.id.startsWith('temp-')
  );
}
