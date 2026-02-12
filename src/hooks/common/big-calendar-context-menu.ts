import type { CalendarEvent } from '@/@types/common/big-calendar';

import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';

const COMPLETABLE_STATUSES = [
  'draft',
  'scheduled',
  'confirmed',
  'in_progress',
  'late'
];

export function useEventContextMenu(event: CalendarEvent) {
  const calendar = useCalendarContext();

  const hasPatient = Boolean(event.patientId);
  const hasVisitId = Boolean(event.visitId);
  const status = event.status;
  const isReadOnly = event.isReadOnly ?? false;
  const isCompleted = status === 'completed';
  const isDragging = calendar.activeEventId !== null;

  const canShowDetails = Boolean(calendar.onShowDetails && hasVisitId);
  const canViewPatient = Boolean(calendar.onViewPatientPress && hasPatient);

  const canComplete =
    Boolean(calendar.onEventStatusToggle) &&
    hasVisitId &&
    Boolean(status) &&
    COMPLETABLE_STATUSES.includes(status ?? '') &&
    !isReadOnly;

  const canMarkLate =
    Boolean(calendar.onMarkLate || calendar.onEventStatusToggle) &&
    hasVisitId &&
    isCompleted &&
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
    canComplete ||
    canMarkLate ||
    canPayInvoice ||
    canDelete;

  const handleShowDetails = () => {
    calendar.onShowDetails?.(event);
  };

  const handleViewPatient = () => {
    calendar.onViewPatientPress?.(event);
  };

  const handleStatusToggle = () => {
    calendar.onEventStatusToggle?.(event);
  };

  const handleMarkLate = () => {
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
    canComplete,
    canMarkLate,
    canPayInvoice,
    canDelete,
    isCompleted,
    isDragging,
    hasAnyAction,
    handleShowDetails,
    handleViewPatient,
    handleStatusToggle,
    handleMarkLate,
    handlePayInvoice,
    handleDelete
  };
}
