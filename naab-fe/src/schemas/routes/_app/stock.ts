import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStockPageBranchIdSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';
import { STOCK_STATUSES } from '@naab/shared/stock';

export const stockSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', ...STOCK_STATUSES]),
  branchId: optionalStockPageBranchIdSearchParam,
  filters: optionalString,
  highlightId: optionalString
});
