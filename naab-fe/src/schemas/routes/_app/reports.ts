import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const reportsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'payments', 'invoices', 'expenses']),
  filters: optionalString,
  highlightId: optionalString
});
