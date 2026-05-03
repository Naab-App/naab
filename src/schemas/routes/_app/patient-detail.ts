import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const patientDetailSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam([
    'patient-information',
    'teeth-diagram',
    'visit-history',
    'invoices',
    'prescriptions'
  ]),
  visitId: optionalStringSearchParam,
  treatmentPlanId: optionalStringSearchParam,
  filters: optionalStringSearchParam
});
