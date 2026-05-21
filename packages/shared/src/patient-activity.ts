import { floorTimestampToIntervalMs } from './time';

export { floorTimestampToIntervalMs };

export const PATIENT_ACTIVITY_IDLE_DAYS = 30;
export const PATIENT_ACTIVITY_IDLE_MS =
  PATIENT_ACTIVITY_IDLE_DAYS * 24 * 60 * 60 * 1000;

export const PATIENT_ACTIVITY_FILTER_VALUES = [
  'recently_visited',
  'idle',
  'no_visits'
] as const;

export type PatientActivityFilter = (typeof PATIENT_ACTIVITY_FILTER_VALUES)[number];

export const PATIENT_ACTIVITY_TAB_FILTER_VALUES = [
  'all',
  ...PATIENT_ACTIVITY_FILTER_VALUES
] as const;

export type PatientActivityTabFilter =
  (typeof PATIENT_ACTIVITY_TAB_FILTER_VALUES)[number];

export function getPatientActivityReferenceTimestampMs(
  nowMs: number = Date.now()
): number {
  return floorTimestampToIntervalMs(nowMs);
}

export function getPatientActivityFilter(params: {
  visitCount: number;
  lastVisitAt: string | null;
  referenceTimestamp: number;
}): PatientActivityFilter {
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

export function matchesPatientActivity(params: {
  visitCount: number;
  lastVisitAt: number | undefined;
  activityFilter: PatientActivityFilter | undefined;
  referenceTimestamp: number;
}): boolean {
  if (params.activityFilter === undefined) {
    return true;
  }

  const hasVisitHistory =
    params.visitCount > 0 && params.lastVisitAt !== undefined;

  if (params.activityFilter === 'no_visits') {
    return !hasVisitHistory;
  }

  if (!hasVisitHistory) {
    return false;
  }

  const idleDuration = params.referenceTimestamp - params.lastVisitAt!;

  if (params.activityFilter === 'recently_visited') {
    return idleDuration <= PATIENT_ACTIVITY_IDLE_MS;
  }

  return idleDuration > PATIENT_ACTIVITY_IDLE_MS;
}
