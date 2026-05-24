import type {
  InvoiceListItem,
  InvoiceResponse
} from '@/lib/convex/data/invoices';

export type InvoicePrintSource = InvoiceListItem | InvoiceResponse;

export type InvoicePrintTreatmentRow = NonNullable<
  InvoicePrintSource['treatments']
>[number];
