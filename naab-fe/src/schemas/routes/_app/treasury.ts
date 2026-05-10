import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const treasurySearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['top-doctors', 'transactions']),
  filters: optionalStringSearchParam
});
