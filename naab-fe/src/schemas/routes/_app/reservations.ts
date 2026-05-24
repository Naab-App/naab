import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalIsoDateSearchParam,
  optionalUuidSearchParam
} from '@/schemas/common/search-params';

export const reservationsSearchSchema = createSearchValidator({
  dentistId: optionalUuidSearchParam,
  date: optionalIsoDateSearchParam,
  view: optionalEnumSearchParam(['month', 'doctor'])
});
