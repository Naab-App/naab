import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { PATIENT_ACTIVITY_FILTER_VALUES } from '@/utils/common/patient-activity-filter';

export const patientsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(PATIENT_ACTIVITY_FILTER_VALUES),
  filters: optionalStringSearchParam
});
