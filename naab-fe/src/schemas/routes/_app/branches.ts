import {
  createSearchValidator,
  optionalStringSearchParam as optionalString,
  optionalUuidSearchParam
} from '@/schemas/common/search-params';

export const branchesSearchSchema = createSearchValidator({
  filters: optionalString,
  editId: optionalUuidSearchParam,
  highlightId: optionalUuidSearchParam
});

export type BranchesSearch = ReturnType<typeof branchesSearchSchema>;
