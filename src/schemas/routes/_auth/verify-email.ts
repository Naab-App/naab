import { optionalEmailSearchParam } from '@/schemas/common/search-params';
import { z } from 'zod';

export const verifyEmailSearchSchema = z.object({
  email: optionalEmailSearchParam
});
