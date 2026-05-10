import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStockPageBranchIdSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const stockSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam([
    'all',
    'in_stock',
    'low_stock',
    'out_of_stock'
  ]),
  branchId: optionalStockPageBranchIdSearchParam,
  filters: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});
