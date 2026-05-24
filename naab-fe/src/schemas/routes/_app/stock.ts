import { STOCK_STATUSES } from '@naab/shared/stock';
import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStockPageBranchIdSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

const STOCK_TAB_FILTER_VALUES = ['all', ...STOCK_STATUSES] as const;

export type StockTabFilter = (typeof STOCK_TAB_FILTER_VALUES)[number];

export const stockSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(STOCK_TAB_FILTER_VALUES),
  branchId: optionalStockPageBranchIdSearchParam,
  filters: optionalString,
  highlightId: optionalString
});
