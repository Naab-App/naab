import type {
  GetTreatmentsQueryParams,
  TreatmentSortBy
} from '@/api/treatments/types';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import type { ColumnSortMapping } from '@/hooks/common/sorting';

const COLUMN_SORT_MAPPING: ColumnSortMapping<TreatmentSortBy> = {
  name: 'name',
  price: 'price',
  color: 'color',
  status: 'isActive'
};

const DEFAULT_TAB_FILTER: TreatmentTabFilter = 'all';

function buildTreatmentsQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetTreatmentsQueryParams {
  const params: GetTreatmentsQueryParams = {};
  if (tab === 'active') params.isActive = true;
  if (tab === 'inactive') params.isActive = false;
  if (search) params.search = search;
  if (filter) params.filter = filter;

  return params;
}
