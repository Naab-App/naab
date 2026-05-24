import type { RangeDays, VisibleHours, WorkingHours } from '@/@types/common/big-calendar';
import type { ReservationsCalendarView } from '@/utils/pages/_app/reservations/visit-query-window';

export const DOCTOR_COLORS = [
  '#4f46e5',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#be185d',
  '#16a34a',
  '#ea580c',
  '#2563eb'
] as const;

export const DEFAULT_VISIT_DURATION_MINUTES = 30;
export const RESERVATIONS_DEFAULT_VIEW: ReservationsCalendarView = 'doctor';
export const RESERVATIONS_FILTER_RANGE_DAYS: RangeDays = 1;
export const CALENDAR_DAY_SEARCH_PARAM_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const DEFAULT_VISIBLE_HOURS: VisibleHours = { from: 0, to: 24 };

export const DEFAULT_WORKING_HOURS: WorkingHours = {
  0: { from: 9, to: 17 },
  1: { from: 9, to: 17 },
  2: { from: 9, to: 17 },
  3: { from: 9, to: 17 },
  4: { from: 9, to: 17 },
  5: { from: 9, to: 17 },
  6: { from: 9, to: 17 }
};
