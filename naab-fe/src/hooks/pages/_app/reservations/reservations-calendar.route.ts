import { normalizePathname } from '@/utils/core/pathname';
import {
  CALENDAR_DAY_SEARCH_PARAM_PATTERN,
  RESERVATIONS_DEFAULT_VIEW
} from '@/hooks/pages/_app/reservations/reservations-calendar.constants';
import type { ReservationsCalendarView } from '@/utils/pages/_app/reservations/visit-query-window';

export interface ActiveReservationsRouteSearch {
  dentistId?: string;
  date?: string;
  view?: ReservationsCalendarView;
}

export function parseCalendarDaySearchParam(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  const match = value.match(CALENDAR_DAY_SEARCH_PARAM_PATTERN);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function parseCalendarViewSearchParam(
  value: string | null
): ReservationsCalendarView | null {
  return value === 'month' || value === 'doctor' ? value : null;
}

export function formatCalendarDaySearchParam(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function getActiveReservationsRouteSearch(
  pathname: string,
  search: unknown
): ActiveReservationsRouteSearch | null {
  if (normalizePathname(pathname) !== '/reservations') {
    return null;
  }

  if (!search || typeof search !== 'object' || Array.isArray(search)) {
    return {};
  }

  const searchRecord = search as Record<string, unknown>;

  return {
    dentistId:
      typeof searchRecord.dentistId === 'string'
        ? searchRecord.dentistId
        : undefined,
    date: typeof searchRecord.date === 'string' ? searchRecord.date : undefined,
    view:
      typeof searchRecord.view === 'string'
        ? (parseCalendarViewSearchParam(searchRecord.view) ?? undefined)
        : undefined
  };
}

export function readInitialCalendarDateFromSearch(): Date | null {
  if (!isReservationsWindowPathname()) {
    return null;
  }

  return parseCalendarDaySearchParam(
    new URLSearchParams(window.location.search).get('date')
  );
}

export function isReservationsWindowPathname(): boolean {
  return (
    typeof window !== 'undefined' &&
    normalizePathname(window.location.pathname) === '/reservations'
  );
}

export function readInitialCalendarViewFromSearch(): ReservationsCalendarView {
  if (!isReservationsWindowPathname()) {
    return RESERVATIONS_DEFAULT_VIEW;
  }

  return (
    parseCalendarViewSearchParam(
      new URLSearchParams(window.location.search).get('view')
    ) ?? RESERVATIONS_DEFAULT_VIEW
  );
}
