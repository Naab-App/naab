import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const clinicSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['top-doctors', 'transactions', 'expenses']),
  filters: optionalString
});
