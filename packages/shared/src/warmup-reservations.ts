export const RESERVATIONS_WARMUP_DENTISTS_SUMMARY_LIMIT = 200;
export const RESERVATIONS_WARMUP_PATIENTS_LIST_LIMIT = 500;
export const RESERVATIONS_WARMUP_PATIENTS_SUMMARY_LIMIT = 100;
export const RESERVATIONS_WARMUP_BRANCHES_LIMIT = 100;

/**
 * Default reservations calendar visit list args (doctor day view).
 * Shared by BE warmup handlers and FE calendar mount so query keys match.
 */
export function getReservationsInitialVisitListParams(nowMs: number = Date.now()) {
  const dayStart = new Date(nowMs);
  dayStart.setHours(0, 0, 0, 0);

  const start = new Date(dayStart);
  start.setDate(start.getDate() - 1);

  const end = new Date(dayStart);
  end.setDate(end.getDate() + 2);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    sortBy: 'scheduledAt' as const,
    sortOrder: 'asc' as const
  };
}

/** Matches `useReservationsCalendar` dentist summary mount args. */
export function getReservationsDentistsSummaryParams(
  mustIncludeDentistId?: string | null
) {
  return {
    page: 1 as const,
    limit: RESERVATIONS_WARMUP_DENTISTS_SUMMARY_LIMIT,
    ...(mustIncludeDentistId ? { mustInclude: mustIncludeDentistId } : {})
  };
}

export function getReservationsPatientsListParams() {
  return {
    page: 1 as const,
    limit: RESERVATIONS_WARMUP_PATIENTS_LIST_LIMIT
  };
}

export function getReservationsPatientsSummaryParams() {
  return {
    page: 1 as const,
    limit: RESERVATIONS_WARMUP_PATIENTS_SUMMARY_LIMIT
  };
}

export function getReservationsBranchesListParams() {
  return {
    limit: RESERVATIONS_WARMUP_BRANCHES_LIMIT,
    isActive: true as const
  };
}
