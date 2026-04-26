import {
  createSearchValidator,
  optionalEmailSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const setNewPasswordSearchSchema = createSearchValidator({
  email: optionalEmailSearchParam,
  otp: optionalStringSearchParam
});
