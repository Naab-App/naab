import {
  createSearchValidator,
  optionalLiteralSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const signInSearchSchema = createSearchValidator({
  oauth: optionalLiteralSearchParam('google'),
  error: optionalString,
  error_description: optionalString,
  invitationId: optionalString
});
