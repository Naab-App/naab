import type {
  InvoiceListItem,
  InvoiceResponse
} from '@/lib/convex/data/invoices';

export type InvoicePrintSource = InvoiceListItem | InvoiceResponse;

export interface InvoicePrintTreatmentRow {
  id: string;
  treatmentName: string;
  toothNumber: number;
  effectivePrice: number | string | null | undefined;
}

export function getInvoiceDueDate(
  invoice: InvoicePrintSource
): string | null | undefined {
  return (invoice as { dueDate?: string | null }).dueDate ?? null;
}
