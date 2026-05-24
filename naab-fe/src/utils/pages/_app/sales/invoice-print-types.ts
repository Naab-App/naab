import type {
  InvoiceListItem,
  InvoiceResponse
} from '@/lib/convex/data/invoices';
import type { TreatmentScope } from '@naab/shared/clinical';

export type InvoicePrintSource = InvoiceListItem | InvoiceResponse;

export interface InvoicePrintTreatmentPlacement {
  scope?: TreatmentScope | null;
  toothNumber: number;
  toothNumbers: number[];
}

export interface InvoicePrintTreatmentRow {
  id: string;
  treatmentName: string;
  toothNumber: number;
  toothNumbers?: number[];
  scope?: TreatmentScope | null;
  effectivePrice: number | string | null | undefined;
  placements?: InvoicePrintTreatmentPlacement[];
}

export function getInvoiceDueDate(
  invoice: InvoicePrintSource
): string | null | undefined {
  return (invoice as { dueDate?: string | null }).dueDate ?? null;
}
