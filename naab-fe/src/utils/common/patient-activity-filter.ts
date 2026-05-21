import {
  PATIENT_ACTIVITY_TAB_FILTER_VALUES,
  type PatientActivityFilter as PatientActivityQueryFilter,
  getPatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@naab/shared/patient-activity';

export const PATIENT_ACTIVITY_FILTER_VALUES =
  PATIENT_ACTIVITY_TAB_FILTER_VALUES;

export type PatientActivityFilter =
  (typeof PATIENT_ACTIVITY_FILTER_VALUES)[number];

export type { PatientActivityQueryFilter };

export const DEFAULT_PATIENT_ACTIVITY_FILTER =
  'all' satisfies PatientActivityFilter;

export { getPatientActivityFilter, getPatientActivityReferenceTimestampMs };
