import type { CalendarEvent } from '@/@types/common/big-calendar';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

export function useEventContextMenu(event: CalendarEvent) {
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
  const patientArrived = calendar.getEffectivePatientArrived(event);
  const canShowDetails = Boolean(calendar.onShowDetails && visitId);
  const canViewPatient = Boolean(calendar.onViewPatientPress && patientId);
  const canTogglePatientArrival =
    Boolean(calendar.onPatientArrivalChange) &&
    Boolean(visitId) &&
    isVisitPatientAttendanceToggleable(status) &&
    !isReadOnly;
  const canPayInvoice =
    Boolean(calendar.onPayInvoicePress) &&
    Boolean(invoiceId) &&
    !isOptimisticInvoiceId(invoiceId) &&
    invoiceStatus !== 'paid';
  const canDelete = Boolean(calendar.onEventsDelete) && !isReadOnly;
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
    hasAnyAction,
    handleShowDetails: () => calendar.onShowDetails?.(event),
    handleViewPatient: () => calendar.onViewPatientPress?.(event),
    handlePatientArrivalToggle: () => {
      const next = !patientArrived;
      calendar.setPendingPatientArrival(id, next);
      calendar.onPatientArrivalChange?.(event, next);
    },
    handlePayInvoice: () => calendar.onPayInvoicePress?.(event),
    handleDelete: () => calendar.onEventsDelete?.([event])
  };
}
