import {
  createSearchValidator,
  optionalEmailSearchParam
} from '@/schemas/common/search-params';

export const verifyEmailSearchSchema = createSearchValidator({
  email: optionalEmailSearchParam
});
