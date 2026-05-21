import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const treasurySearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['top-doctors', 'transactions']),
  filters: optionalString
});
