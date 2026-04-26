import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

export function useEventContextMenu(
  event: CalendarEvent,
  isDraggingOverride?: boolean
) {
  const calendar = useCalendarContext();

  const hasPatient = !!event.patientId;
  const hasVisitId = !!event.visitId;
  const status = event.status;
  const isReadOnly = event.isReadOnly ?? false;
  const patientArrived = !!calendar.getEffectivePatientArrivedAtIso(event);
  const isDragging =
    isDraggingOverride !== undefined
      ? isDraggingOverride
      : calendar.activeEventId !== null;

  const canShowDetails = !!(calendar.onShowDetails && hasVisitId);
  const canViewPatient = !!(calendar.onViewPatientPress && hasPatient);

  const canTogglePatientArrival =
    !!calendar.onPatientArrivalChange &&
    hasVisitId &&
    isVisitPatientAttendanceToggleable(status) &&
    !isReadOnly;

  const hasPayableInvoice = !!event.invoiceId;
  const canPayInvoice =
    !!calendar.onPayInvoicePress &&
    hasPayableInvoice &&
    event.invoiceStatus !== 'paid' &&
    event.invoiceStatus !== 'cancelled';

  const canDelete = !!calendar.onEventsDelete && !isReadOnly;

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
    const currentArrived = !!calendar.getEffectivePatientArrivedAtIso(event);
    const next = !currentArrived;
    calendar.setPendingPatientArrival(
      event.id,
      next ? new Date().toISOString() : null
    );
    calendar.onPatientArrivalChange?.(event, next);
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
