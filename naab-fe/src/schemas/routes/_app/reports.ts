import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const reportsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'payments', 'invoices', 'expenses']),
  filters: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});
