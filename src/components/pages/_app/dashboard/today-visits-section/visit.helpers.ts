import { format } from 'date-fns';
import type { Locale } from 'date-fns/locale';
import type {
  TodayVisit,
  TodayVisitsSectionHook
} from '@/hooks/pages/_app/dashboard/today-visits-section';

const LATE_TOGGLEABLE_STATUSES: TodayVisit['status'][] = [
  'draft',
  'scheduled',
  'confirmed',
  'in_progress',
  'completed',
  'late'
];

export interface VisitTimingState {
  isPast: boolean;
  isCurrent: boolean;
  isUpcoming: boolean;
  timeLabel: string;
}

export interface VisitDisplayLabels {
  patientLabel: string;
  dentistLabel: string;
}

export interface VisitActionState {
  canShowDetails: boolean;
  canViewPatient: boolean;
  canToggleLate: boolean;
  canPayInvoice: boolean;
  canDelete: boolean;
  hasAnyAction: boolean;
}

interface GetVisitTimingStateParams {
  visit: TodayVisit;
  now: Date;
  locale: Locale;
  happeningNowLabel: string;
}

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

interface GetVisitDisplayLabelsParams {
  visit: TodayVisit;
  unknownPatientLabel: string;
  unknownDentistLabel: string;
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

interface GetVisitActionStateParams {
  visit: TodayVisit;
  todayVisits: TodayVisitsSectionHook;
}

export function getVisitActionState(
  params: GetVisitActionStateParams
): VisitActionState {
  const { visit, todayVisits } = params;
  const canShowDetails = Boolean(visit.id);
  const canViewPatient = todayVisits.canViewPatient && Boolean(visit.patientId);
  const canToggleLate =
    todayVisits.canUpdateVisit &&
    Boolean(visit.id) &&
    LATE_TOGGLEABLE_STATUSES.includes(visit.status) &&
    !visit.isReadOnly;
  const canPayInvoice =
    todayVisits.canPayInvoice &&
    Boolean(visit.invoiceId) &&
    visit.invoiceStatus !== 'paid' &&
    visit.invoiceStatus !== 'cancelled';
  const canDelete = todayVisits.canDeleteVisit && !visit.isReadOnly;

  return {
    canShowDetails,
    canViewPatient,
    canToggleLate,
    canPayInvoice,
    canDelete,
    hasAnyAction:
      canShowDetails ||
      canViewPatient ||
      canToggleLate ||
      canPayInvoice ||
      canDelete
  };
}
