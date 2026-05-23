import type {
  FamilySortBy,
  GetFamiliesQueryParams
} from '@/lib/convex/data/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { serializeBackendRuleFilter } from '@/utils/common/filter-serializer';

export const FAMILIES_COLUMN_SORT_MAPPING: ColumnSortMapping<FamilySortBy> = {
  name: 'name',
  headPatientName: 'headPatientName',
  memberCount: { field: 'memberCount', type: 'number' }
};

export const FAMILIES_CONVEX_MAX_LIMIT = 100;

export const FAMILIES_DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

export function familiesTabToParams(
  tab: FamilyTabFilter
): Partial<GetFamiliesQueryParams> {
  if (tab === 'outstanding') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'familyTotalUnpaid',
        operator: 'gt',
        value: 0
      })
    };
  }
  if (tab === 'upcoming') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'upcomingVisitCount',
        operator: 'gt',
        value: 0
      })
    };
  }
  if (tab === 'noMembers') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'memberCount',
        operator: 'eq',
        value: 0
      })
    };
  }

  return {};
}
