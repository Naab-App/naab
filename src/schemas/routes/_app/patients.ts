import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const patientsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'active', 'inactive']),
  filters: optionalStringSearchParam
});
