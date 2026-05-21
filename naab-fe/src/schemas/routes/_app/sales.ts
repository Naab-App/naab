import { INVOICE_LIST_STATUSES } from '@naab/shared/billing';
import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const salesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', ...INVOICE_LIST_STATUSES]),
  filters: optionalString,
  highlightId: optionalString,
  paymentId: optionalString
});
