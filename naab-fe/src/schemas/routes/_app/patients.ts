import { PATIENT_ACTIVITY_FILTER_VALUES } from '@naab/shared/patient-activity';
import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

const PATIENT_TAB_FILTER_VALUES = [
  'all',
  ...PATIENT_ACTIVITY_FILTER_VALUES
] as const;

export type PatientTabFilter = (typeof PATIENT_TAB_FILTER_VALUES)[number];

export const patientsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(PATIENT_TAB_FILTER_VALUES),
  filters: optionalString
});
