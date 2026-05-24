import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';
import { INVOICE_LIST_STATUSES } from '@naab/shared/billing';

const SALES_TAB_VALUES = ['all', ...INVOICE_LIST_STATUSES] as const;

export const salesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(SALES_TAB_VALUES),
  filters: optionalString,
  highlightId: optionalString,
  paymentId: optionalString
});

export type SalesSearch = ReturnType<typeof salesSearchSchema>;

export type SalesTabFilter = NonNullable<SalesSearch['tab']>;
