import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const patientDetailSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam([
    'patient-information',
    'teeth-diagram',
    'visit-history',
    'invoices',
    'prescriptions'
  ]),
  visitId: optionalString,
  treatmentPlanId: optionalString,
  filters: optionalString
});
