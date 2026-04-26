import {
  createSearchValidator,
  optionalUuidSearchParam
} from '@/schemas/common/search-params';

export const reservationsSearchSchema = createSearchValidator({
  dentistId: optionalUuidSearchParam
});
