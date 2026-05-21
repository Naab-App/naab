import type { CalendarEvent } from '@/@types/common/big-calendar';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

export function useEventContextMenu(
  event: CalendarEvent,
  isDraggingOverride?: boolean
) {
  const calendar = useCalendarContext();
  const {
    patientId,
    visitId,
    status,
    isReadOnly = false,
    invoiceId,
    invoiceStatus,
    id
  } = event;
  const hasPatient = !!patientId;
  const hasVisitId = !!visitId;
  const patientArrived = calendar.getEffectivePatientArrived(event);
  const isDragging = isDraggingOverride ?? calendar.activeEventId !== null;
  const canShowDetails = !!(calendar.onShowDetails && hasVisitId);
  const canViewPatient = !!(calendar.onViewPatientPress && hasPatient);
  const canTogglePatientArrival =
    !!calendar.onPatientArrivalChange &&
    hasVisitId &&
    isVisitPatientAttendanceToggleable(status) &&
    !isReadOnly;
  const canPayInvoice =
    !!calendar.onPayInvoicePress &&
    !!invoiceId &&
    !isOptimisticInvoiceId(invoiceId) &&
    invoiceStatus !== 'paid';
  const canDelete = !!calendar.onEventsDelete && !isReadOnly;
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
      const next = !calendar.getEffectivePatientArrived(event);
      calendar.setPendingPatientArrival(id, next);
      calendar.onPatientArrivalChange?.(event, next);
    },
    handlePayInvoice: () => calendar.onPayInvoicePress?.(event),
    handleDelete: () => calendar.onEventsDelete?.([event])
  };
}
