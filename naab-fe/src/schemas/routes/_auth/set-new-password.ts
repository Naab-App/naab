import {
  createSearchValidator,
  optionalEmailSearchParam,
  optionalVerificationCodeSearchParam
} from '@/schemas/common/search-params';

export const setNewPasswordSearchSchema = createSearchValidator({
  email: optionalEmailSearchParam,
  otp: optionalVerificationCodeSearchParam
});
