import type {
  GetVisitActionStateParams,
  GetVisitTimingStateParams,
  VisitActionState,
  VisitTimingState
} from '@/@types/pages/_app/dashboard/today-visits-section/visit.helpers';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { format } from 'date-fns';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

export function getVisitTimingState(
  params: GetVisitTimingStateParams
): VisitTimingState {
  const { visit, now, locale, happeningNowLabel } = params;
  const isCurrent = visit.startTime <= now && visit.endTime > now;
  const isPast = visit.endTime <= now;
  const isUpcoming = now < visit.startTime;

  return {
    isPast,
    isCurrent,
    isUpcoming,
    timeLabel: isCurrent
      ? happeningNowLabel
      : format(visit.startTime, 'h:mm a', { locale })
  };
}

export function getVisitActionState(
  params: GetVisitActionStateParams
): VisitActionState {
  const { visit, todayVisits } = params;
  const canShowDetails = Boolean(visit.id);
  const canViewPatient = todayVisits.canViewPatient && Boolean(visit.patientId);
  const canTogglePatientArrival =
    todayVisits.canUpdateVisit &&
    Boolean(visit.id) &&
    isVisitPatientAttendanceToggleable(visit.status) &&
    !visit.isReadOnly;
  const canPayInvoice =
    todayVisits.canPayInvoice &&
    Boolean(visit.invoiceId) &&
    !isOptimisticInvoiceId(visit.invoiceId) &&
    visit.invoiceStatus !== 'paid';
  const canDelete = todayVisits.canDeleteVisit && !visit.isReadOnly;

  return {
    canShowDetails,
    canViewPatient,
    canTogglePatientArrival,
    patientArrived:
      visit.raw.patientArrived ?? Boolean(visit.raw.patientArrivedAt),
    canPayInvoice,
    canDelete,
    hasAnyAction:
      canShowDetails ||
      canViewPatient ||
      canTogglePatientArrival ||
      canPayInvoice ||
      canDelete
  };
}
