import type { EventColor } from '@/@types/common/big-calendar';
import type { InvoiceStatus, VisitStatus } from '@/api/visits/types';

const STATUS_COLOR_MAP: Record<string, EventColor> = {
  draft: 'gray',
  scheduled: 'blue',
  confirmed: 'green',
  in_progress: 'purple',
  completed: 'gray',
  cancelled: 'red',
  no_show: 'orange',
  late: 'red'
};

export function mapVisitStatusToColor(status: VisitStatus): EventColor {
  return STATUS_COLOR_MAP[status] ?? 'blue';
}

const LATE_ELIGIBLE_VISIT_STATUSES = new Set([
  'draft',
  'scheduled',
  'confirmed',
  'in_progress',
  'late'
]);

const LOCKED_INVOICE_STATUSES: InvoiceStatus[] = ['paid', 'partial'];

export function isVisitLate(
  status: string,
  endTime: string | null | undefined
): boolean {
  if (!endTime) return false;
  if (!LATE_ELIGIBLE_VISIT_STATUSES.has(status)) return false;
  return new Date(endTime) < new Date();
}

export function isVisitInvoiceLocked(
  invoiceStatus: InvoiceStatus | null | undefined
): boolean {
  if (!invoiceStatus) return false;
  return LOCKED_INVOICE_STATUSES.includes(invoiceStatus);
}
