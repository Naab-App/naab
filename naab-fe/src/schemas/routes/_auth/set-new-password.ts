import {
  createSearchValidator,
  optionalEmailSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const setNewPasswordSearchSchema = createSearchValidator({
  email: optionalEmailSearchParam,
  otp: optionalString
});
