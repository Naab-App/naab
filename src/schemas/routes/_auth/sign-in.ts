import {
  optionalLiteralSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const signInSearchSchema = z.object({
  oauth: optionalLiteralSearchParam('google'),
  error: optionalStringSearchParam,
  error_description: optionalStringSearchParam
});
