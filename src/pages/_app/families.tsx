import type { GetFamiliesQueryParams } from '@/api/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import {
  combineSerializedBackendFilters,
  serializeBackendRuleFilter
} from '@/utils/common/filter-serializer';

const COLUMN_SORT_MAPPING: ColumnSortMapping = {
  name: 'name',
  headPatientName: 'headPatientName',
  memberCount: 'memberCount'
};

const DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

function getFamiliesTabFilter(
  tabValue: FamilyTabFilter | undefined
): string | undefined {
  if (tabValue === 'single') {
    return serializeBackendRuleFilter({
      field: 'memberCount',
      operator: 'eq',
      value: 1
    });
  }

  if (tabValue === 'multiple') {
    return serializeBackendRuleFilter({
      field: 'memberCount',
      operator: 'gt',
      value: 1
    });
  }

  return undefined;
}

function buildFamiliesQueryParams(
  tabValue: FamilyTabFilter | undefined,
  search: string | undefined,
  filter: string | undefined
): GetFamiliesQueryParams | undefined {
  const params: GetFamiliesQueryParams = {};
  const combinedFilter = combineSerializedBackendFilters([
    filter,
    getFamiliesTabFilter(tabValue)
  ]);

  if (search) {
    params.search = search;
  }
  if (combinedFilter) {
    params.filter = combinedFilter;
  }

  return Object.keys(params).length > 0 ? params : undefined;
}
