import type {
  TodayVisit,
  TodayVisitsSectionHook
} from '@/hooks/pages/_app/dashboard/today-visits-section';
import type { Locale } from 'date-fns/locale';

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
  canTogglePatientArrival: boolean;
  patientArrived: boolean;
  canPayInvoice: boolean;
  canDelete: boolean;
  hasAnyAction: boolean;
}

export interface GetVisitTimingStateParams {
  visit: TodayVisit;
  now: Date;
  locale: Locale;
  happeningNowLabel: string;
}

export interface GetVisitDisplayLabelsParams {
  visit: TodayVisit;
  unknownPatientLabel: string;
  unknownDentistLabel: string;
}

export interface GetVisitActionStateParams {
  visit: TodayVisit;
  todayVisits: TodayVisitsSectionHook;
}
