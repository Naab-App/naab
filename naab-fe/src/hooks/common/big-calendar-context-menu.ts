import type { CalendarEvent } from '@/@types/common/big-calendar';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

export function useEventContextMenu(
  event: CalendarEvent,
  isDraggingOverride?: boolean
) {
  const calendar = useCalendarContext();
  const patientArrived = calendar.getEffectivePatientArrived(event);
  const isDragging = isDraggingOverride ?? calendar.activeEventId !== null;
  const canShowDetails = !!(calendar.onShowDetails && event.visitId);
  const canViewPatient = !!(calendar.onViewPatientPress && event.patientId);
  const canTogglePatientArrival =
    !!calendar.onPatientArrivalChange &&
    !!event.visitId &&
    isVisitPatientAttendanceToggleable(event.status) &&
    !event.isReadOnly;
  const canPayInvoice =
    !!calendar.onPayInvoicePress &&
    !!event.invoiceId &&
    !isOptimisticInvoiceId(event.invoiceId) &&
    event.invoiceStatus !== 'paid';
  const canDelete = !!calendar.onEventsDelete && !event.isReadOnly;
  const hasAnyAction =
    canShowDetails ||
    canViewPatient ||
    canTogglePatientArrival ||
    canPayInvoice ||
    canDelete;

  return {
    canShowDetails,
    canViewPatient,
    canTogglePatientArrival,
    patientArrived,
    canPayInvoice,
    canDelete,
    isDragging,
    hasAnyAction,
    handleShowDetails: () => calendar.onShowDetails?.(event),
    handleViewPatient: () => calendar.onViewPatientPress?.(event),
    handlePatientArrivalToggle: () => {
      const next = !patientArrived;
      calendar.setPendingPatientArrival(event.id, next);
      calendar.onPatientArrivalChange?.(event, next);
    },
    handlePayInvoice: () => calendar.onPayInvoicePress?.(event),
    handleDelete: () => calendar.onEventsDelete?.([event])
  };
}
