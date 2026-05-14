import type {
  GetVisitActionStateParams,
  GetVisitDisplayLabelsParams,
  GetVisitTimingStateParams,
  VisitActionState,
  VisitDisplayLabels,
  VisitTimingState
} from '@/@types/pages/_app/dashboard/today-visits-section/visit.helpers';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { format } from 'date-fns';
import { isVisitPatientAttendanceToggleable } from '@/utils/common/visit-status';

export type {
  VisitActionState,
  VisitDisplayLabels,
  VisitTimingState
} from '@/@types/pages/_app/dashboard/today-visits-section/visit.helpers';

export function getVisitTimingState(
  params: GetVisitTimingStateParams
): VisitTimingState {
  const { visit, now, locale, happeningNowLabel } = params;
  const isPast = visit.startTime < now;
  const isCurrent = visit.startTime <= now && visit.endTime > now;
  const isUpcoming = !isPast && !isCurrent;

  return {
    isPast,
    isCurrent,
    isUpcoming,
    timeLabel: isCurrent
      ? happeningNowLabel
      : format(visit.startTime, 'h:mm a', { locale })
  };
}

export function getVisitDisplayLabels(
  params: GetVisitDisplayLabelsParams
): VisitDisplayLabels {
  const { visit, unknownPatientLabel, unknownDentistLabel } = params;

  return {
    patientLabel: visit.patientName || unknownPatientLabel,
    dentistLabel: visit.dentistName || unknownDentistLabel
  };
}

export function getVisitActionState(
  params: GetVisitActionStateParams
): VisitActionState {
  const { visit, todayVisits } = params;
  const patientArrived =
    visit.raw.patientArrived ?? !!visit.raw.patientArrivedAt;
  const canShowDetails = !!visit.id;
  const canViewPatient = todayVisits.canViewPatient && !!visit.patientId;
  const canTogglePatientArrival =
    todayVisits.canUpdateVisit &&
    !!visit.id &&
    isVisitPatientAttendanceToggleable(visit.status) &&
    !visit.isReadOnly;
  const canPayInvoice =
    todayVisits.canPayInvoice &&
    !!visit.invoiceId &&
    !isOptimisticInvoiceId(visit.invoiceId) &&
    visit.invoiceStatus !== 'paid';
  const canDelete = todayVisits.canDeleteVisit && !visit.isReadOnly;

  return {
    canShowDetails,
    canViewPatient,
    canTogglePatientArrival,
    patientArrived,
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
