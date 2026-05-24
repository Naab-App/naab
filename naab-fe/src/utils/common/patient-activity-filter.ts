import type { PatientActivityTabFilter } from '@naab/shared/patient-activity';

export type {
  PatientActivityTabFilter as PatientActivityFilter,
  PatientActivityFilter as PatientActivityQueryFilter
} from '@naab/shared/patient-activity';

export {
  getPatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@naab/shared/patient-activity';

export const DEFAULT_PATIENT_ACTIVITY_FILTER =
  'all' satisfies PatientActivityTabFilter;
