import { v } from 'convex/values';
import type { Doc } from '../_generated/dataModel';

const PATIENT_ACTIVITY_IDLE_DAYS = 30;
const PATIENT_ACTIVITY_IDLE_MS =
  PATIENT_ACTIVITY_IDLE_DAYS * 24 * 60 * 60 * 1000;

export const patientActivityFilterValidator = v.union(
  v.literal('recently_visited'),
  v.literal('idle'),
  v.literal('no_visits')
);

export type PatientActivityFilter = 'recently_visited' | 'idle' | 'no_visits';

export function matchesPatientActivity(
  patient: Doc<'patients'>,
  activityFilter: PatientActivityFilter | undefined,
  referenceTimestamp: number
): boolean {
  if (activityFilter === undefined) {
    return true;
  }

  const lastVisitAt = patient.lastVisitAt;
  const hasVisitHistory = patient.visitCount > 0 && lastVisitAt !== undefined;

  if (activityFilter === 'no_visits') {
    return !hasVisitHistory;
  }

  if (!hasVisitHistory) {
    return false;
  }

  const idleDuration = referenceTimestamp - lastVisitAt;

  if (activityFilter === 'recently_visited') {
    return idleDuration <= PATIENT_ACTIVITY_IDLE_MS;
  }

  return idleDuration > PATIENT_ACTIVITY_IDLE_MS;
}
