import {
  createSearchValidator,
  optionalLiteralSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const signInSearchSchema = createSearchValidator({
  oauth: optionalLiteralSearchParam('google'),
  error: optionalStringSearchParam,
  error_description: optionalStringSearchParam,
  invitationId: optionalStringSearchParam
});
