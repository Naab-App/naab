import { v } from 'convex/values';
import {
  PATIENT_ACTIVITY_FILTER_VALUES,
  matchesPatientActivity as matchesPatientActivityFilter,
  type PatientActivityFilter
} from '@naab/shared/patient-activity';
import type { Doc } from '../_generated/dataModel';

export type { PatientActivityFilter };

export const patientActivityFilterValidator = v.union(
  ...PATIENT_ACTIVITY_FILTER_VALUES.map((value) => v.literal(value))
);

export function matchesPatientActivity(
  patient: Doc<'patients'>,
  activityFilter: PatientActivityFilter | undefined,
  referenceTimestamp: number
): boolean {
  return matchesPatientActivityFilter({
    visitCount: patient.visitCount,
    lastVisitAt: patient.lastVisitAt,
    activityFilter,
    referenceTimestamp
  });
}
