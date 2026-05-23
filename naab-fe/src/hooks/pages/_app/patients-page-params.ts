import type {
  GetPatientsQueryParams,
  PatientSortBy
} from '@/lib/convex/data/patients/types';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  type PatientActivityFilter
} from '@/utils/common/patient-activity-filter';

export const PATIENTS_COLUMN_SORT_MAPPING: ColumnSortMapping<PatientSortBy> = {
  name: 'fullName',
  family: 'familyName',
  phone: 'phone',
  totalAmount: { field: 'totalInvoiced', type: 'number' },
  totalPaid: { field: 'totalPaid', type: 'number' },
  totalUnpaid: { field: 'totalUnpaid', type: 'number' }
};

export function patientsTabToParams(
  tab: PatientActivityFilter
): Partial<GetPatientsQueryParams> {
  if (tab !== DEFAULT_PATIENT_ACTIVITY_FILTER) {
    return { activityFilter: tab };
  }

  return {};
}
