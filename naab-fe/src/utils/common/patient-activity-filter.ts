export const PATIENT_ACTIVITY_FILTER_VALUES = [
  'all',
  'recently_visited',
  'idle',
  'no_visits'
] as const;

export type PatientActivityFilter =
  (typeof PATIENT_ACTIVITY_FILTER_VALUES)[number];

export type PatientActivityQueryFilter = Exclude<PatientActivityFilter, 'all'>;

export const DEFAULT_PATIENT_ACTIVITY_FILTER =
  'all' satisfies PatientActivityFilter;

const PATIENT_ACTIVITY_REFERENCE_INTERVAL_MS = 60 * 60 * 1000;
const PATIENT_ACTIVITY_IDLE_MS = 30 * 24 * 60 * 60 * 1000;

export function getPatientActivityReferenceTimestampMs(
  nowMs: number = Date.now()
): number {
  return (
    Math.floor(nowMs / PATIENT_ACTIVITY_REFERENCE_INTERVAL_MS) *
    PATIENT_ACTIVITY_REFERENCE_INTERVAL_MS
  );
}

export function getPatientActivityFilter(params: {
  visitCount: number;
  lastVisitAt: string | null;
  referenceTimestamp: number;
}): PatientActivityQueryFilter {
  if (params.visitCount <= 0 || !params.lastVisitAt) {
    return 'no_visits';
  }

  const lastVisitTimestamp = new Date(params.lastVisitAt).getTime();
  if (!Number.isFinite(lastVisitTimestamp)) {
    return 'no_visits';
  }

  return params.referenceTimestamp - lastVisitTimestamp <=
    PATIENT_ACTIVITY_IDLE_MS
    ? 'recently_visited'
    : 'idle';
}
