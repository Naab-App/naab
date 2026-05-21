import { STOCK_STATUSES } from '@naab/shared/stock';
import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStockPageBranchIdSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const stockSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', ...STOCK_STATUSES]),
  branchId: optionalStockPageBranchIdSearchParam,
  filters: optionalString,
  highlightId: optionalString
});
