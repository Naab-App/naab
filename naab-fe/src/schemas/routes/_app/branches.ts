import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const branchesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'active', 'inactive']),
  filters: optionalStringSearchParam,
  editId: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});
