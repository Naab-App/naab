import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const salesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'pending', 'partial', 'paid']),
  filters: optionalStringSearchParam,
  highlightId: optionalStringSearchParam,
  paymentId: optionalStringSearchParam
});
