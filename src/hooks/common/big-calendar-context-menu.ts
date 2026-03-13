import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';

const ACCEPTABLE_STATUSES = [
  'draft',
  'scheduled',
  'confirmed',
  'no_show'
] as const;

const REJECTABLE_STATUSES = [
  'draft',
  'scheduled',
  'confirmed',
  'in_progress'
] as const;

export function useEventContextMenu(
  event: CalendarEvent,
  isDraggingOverride?: boolean
) {
  const calendar = useCalendarContext();

  const hasPatient = Boolean(event.patientId);
  const hasVisitId = Boolean(event.visitId);
  const status = event.status;
  const isReadOnly = event.isReadOnly ?? false;
  const isLate = (event.lateByMinutes ?? 0) > 0;
  const isDragging =
    isDraggingOverride !== undefined
      ? isDraggingOverride
      : calendar.activeEventId !== null;

  const canShowDetails = Boolean(calendar.onShowDetails && hasVisitId);
  const canViewPatient = Boolean(calendar.onViewPatientPress && hasPatient);

  const canAccept =
    Boolean(calendar.onEventAccept) &&
    hasVisitId &&
    Boolean(status) &&
    ACCEPTABLE_STATUSES.includes(status as (typeof ACCEPTABLE_STATUSES)[number]) &&
    !isReadOnly;

  const canReject =
    Boolean(calendar.onEventReject) &&
    hasVisitId &&
    Boolean(status) &&
    REJECTABLE_STATUSES.includes(status as (typeof REJECTABLE_STATUSES)[number]) &&
    !isReadOnly;

  const hasPayableInvoice = Boolean(event.invoiceId);
  const canPayInvoice =
    Boolean(calendar.onPayInvoicePress) &&
    hasPayableInvoice &&
    event.invoiceStatus !== 'paid' &&
    event.invoiceStatus !== 'cancelled';

  const canDelete = Boolean(calendar.onEventsDelete) && !isReadOnly;

  const hasAnyAction =
    canShowDetails ||
    canViewPatient ||
    canAccept ||
    canReject ||
    canPayInvoice ||
    canDelete;

  const handleShowDetails = () => {
    calendar.onShowDetails?.(event);
  };

  const handleViewPatient = () => {
    calendar.onViewPatientPress?.(event);
  };

  const handleAccept = () => {
    calendar.onEventAccept?.(event);
  };

  const handleReject = () => {
    calendar.onEventReject?.(event);
  };

  const handlePayInvoice = () => {
    calendar.onPayInvoicePress?.(event);
  };

  const handleDelete = () => {
    calendar.onEventsDelete?.([event]);
  };

  return {
    canShowDetails,
    canViewPatient,
    canAccept,
    canReject,
    canPayInvoice,
    canDelete,
    isLate,
    isDragging,
    hasAnyAction,
    handleShowDetails,
    handleViewPatient,
    handleAccept,
    handleReject,
    handlePayInvoice,
    handleDelete
  };
}
