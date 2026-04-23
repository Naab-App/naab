import {
  optionalEmailSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const setNewPasswordSearchSchema = z.object({
  email: optionalEmailSearchParam,
  otp: optionalStringSearchParam
});
