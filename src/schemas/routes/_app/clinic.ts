import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const clinicSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['top-doctors', 'transactions', 'expenses']),
  filters: optionalStringSearchParam
});
