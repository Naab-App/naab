import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';

const LATE_TOGGLEABLE_STATUSES = [
  'draft',
  'scheduled',
  'confirmed',
  'in_progress',
  'completed',
  'late'
];

export function useEventContextMenu(
  event: CalendarEvent,
  isDraggingOverride?: boolean
) {
  const calendar = useCalendarContext();

  const hasPatient = Boolean(event.patientId);
  const hasVisitId = Boolean(event.visitId);
  const status = event.status;
  const isReadOnly = event.isReadOnly ?? false;
  const isLate = status === 'late';
  const isDragging =
    isDraggingOverride !== undefined
      ? isDraggingOverride
      : calendar.activeEventId !== null;

  const canShowDetails = Boolean(calendar.onShowDetails && hasVisitId);
  const canViewPatient = Boolean(calendar.onViewPatientPress && hasPatient);

  const canToggleLate =
    Boolean(calendar.onMarkLate || calendar.onEventStatusToggle) &&
    hasVisitId &&
    Boolean(status) &&
    LATE_TOGGLEABLE_STATUSES.includes(status ?? '') &&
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
    canToggleLate ||
    canPayInvoice ||
    canDelete;

  const handleShowDetails = () => {
    calendar.onShowDetails?.(event);
  };

  const handleViewPatient = () => {
    calendar.onViewPatientPress?.(event);
  };

  const handleToggleLate = () => {
    if (calendar.onMarkLate) {
      calendar.onMarkLate(event);
    } else {
      calendar.onEventStatusToggle?.(event);
    }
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
    canToggleLate,
    canPayInvoice,
    canDelete,
    isLate,
    isDragging,
    hasAnyAction,
    handleShowDetails,
    handleViewPatient,
    handleToggleLate,
    handlePayInvoice,
    handleDelete
  };
}
