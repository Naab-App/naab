import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const salesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam([
    'all',
    'draft',
    'pending',
    'partial',
    'paid',
    'overdue',
    'cancelled'
  ]),
  filters: optionalStringSearchParam
});
