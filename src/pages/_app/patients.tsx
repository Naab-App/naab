import type {
  GetPatientsQueryParams,
  PatientSortBy
} from '@/api/patients/types';
import type { ColumnSortMapping } from '@/hooks/common/sorting';

const COLUMN_SORT_MAPPING: ColumnSortMapping<PatientSortBy> = {
  name: 'fullName',
  family: 'familyName',
  phone: 'phone',
  status: 'status',
  totalAmount: 'totalInvoiced',
  totalPaid: 'totalPaid',
  totalUnpaid: 'totalUnpaid'
};

function buildPatientsQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetPatientsQueryParams {
  const params: GetPatientsQueryParams = {};
  if (tab === 'active') params.isActive = true;
  if (tab === 'inactive') params.isActive = false;
  if (search) params.search = search;
  if (filter) params.filter = filter;

  return params;
}
