import type {
  AllergySortBy,
  GetAllergiesQueryParams
} from '@/api/allergies/types';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import type { ColumnSortMapping } from '@/hooks/common/sorting';

const COLUMN_SORT_MAPPING: ColumnSortMapping<AllergySortBy> = {
  name: 'name',
  dangerLevel: 'dangerLevel',
  description: 'description'
};

const DEFAULT_TAB_FILTER: AllergyTabFilter = 'all';

function buildAllergiesQueryParams(
  tabValue: AllergyTabFilter | undefined,
  search: string | undefined,
  filter: string | undefined
): GetAllergiesQueryParams {
  const params: GetAllergiesQueryParams = {};
  if (tabValue && tabValue !== 'all') {
    params.dangerLevel = tabValue;
  }
  if (search) {
    params.search = search;
  }
  if (filter) {
    params.filter = filter;
  }

  return params;
}
