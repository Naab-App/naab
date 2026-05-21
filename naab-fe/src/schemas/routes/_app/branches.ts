import {
  createSearchValidator,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const branchesSearchSchema = createSearchValidator({
  filters: optionalString,
  editId: optionalString,
  highlightId: optionalString
});
