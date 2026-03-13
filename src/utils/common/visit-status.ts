import type { EventColor } from '@/@types/common/big-calendar';
import type { InvoiceStatus, VisitStatus } from '@/api/visits/types';

const STATUS_COLOR_MAP: Partial<Record<VisitStatus, EventColor>> = {
  draft: 'gray',
  scheduled: 'blue',
  confirmed: 'green',
  in_progress: 'purple',
  completed: 'gray',
  cancelled: 'red',
  no_show: 'orange'
};

export function mapVisitStatusToColor(status: VisitStatus): EventColor {
  return STATUS_COLOR_MAP[status] ?? 'blue';
}

export function isVisitLate(lateByMinutes?: number | null): boolean {
  return (lateByMinutes ?? 0) > 0;
}

export function isVisitInvoiceLocked(
  _invoiceStatus: InvoiceStatus | null | undefined
): boolean {
  return false;
}
