import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

export function useEventContextMenu(
  event: CalendarEvent,
  isDraggingOverride?: boolean
) {
  const calendar = useCalendarContext();

  const hasPatient = Boolean(event.patientId);
  const hasVisitId = Boolean(event.visitId);
  const status = event.status;
  const isReadOnly = event.isReadOnly ?? false;
  const patientArrived = Boolean(event.patientArrivedAt);
  const isDragging =
    isDraggingOverride !== undefined
      ? isDraggingOverride
      : calendar.activeEventId !== null;

  const canShowDetails = Boolean(calendar.onShowDetails && hasVisitId);
  const canViewPatient = Boolean(calendar.onViewPatientPress && hasPatient);

  const canTogglePatientArrival =
    Boolean(calendar.onPatientArrivalChange) &&
    hasVisitId &&
    isVisitPatientAttendanceToggleable(status) &&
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
    canTogglePatientArrival ||
    canPayInvoice ||
    canDelete;

  const handleShowDetails = () => {
    calendar.onShowDetails?.(event);
  };

  const handleViewPatient = () => {
    calendar.onViewPatientPress?.(event);
  };

  const handlePatientArrivalToggle = () => {
    calendar.onPatientArrivalChange?.(event, !patientArrived);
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
    canTogglePatientArrival,
    patientArrived,
    canPayInvoice,
    canDelete,
    isDragging,
    hasAnyAction,
    handleShowDetails,
    handleViewPatient,
    handlePatientArrivalToggle,
    handlePayInvoice,
    handleDelete
  };
}
