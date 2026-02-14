import type { EventColor } from '@/@types/common/big-calendar';
import type { InvoiceStatus, VisitStatus } from '@/api/visits/types';

const STATUS_COLOR_MAP: Partial<Record<VisitStatus, EventColor>> = {
  draft: 'gray',
  scheduled: 'blue',
  confirmed: 'green',
  in_progress: 'purple',
  completed: 'gray',
  cancelled: 'red',
  no_show: 'orange',
  late: 'gray'
};

export function mapVisitStatusToColor(status: VisitStatus): EventColor {
  return STATUS_COLOR_MAP[status] ?? 'blue';
}

const LOCKED_INVOICE_STATUSES: InvoiceStatus[] = ['paid', 'partial'];

export function isVisitLate(status: string): boolean {
  return status === 'late';
}

export function isVisitInvoiceLocked(
  invoiceStatus: InvoiceStatus | null | undefined
): boolean {
  if (!invoiceStatus) return false;

  return LOCKED_INVOICE_STATUSES.includes(invoiceStatus);
}
