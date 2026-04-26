import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam,
  optionalUuidSearchParam
} from '@/schemas/common/search-params';

export const stockSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam([
    'all',
    'in_stock',
    'low_stock',
    'out_of_stock'
  ]),
  category: optionalStringSearchParam,
  vendor: optionalStringSearchParam,
  branchId: optionalUuidSearchParam,
  filters: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});
