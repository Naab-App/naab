import {
  optionalEmailSearchParam,
  optionalEnumSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const verifyOtpSearchSchema = z.object({
  email: optionalEmailSearchParam,
  type: optionalEnumSearchParam([
    'email-verification',
    'reset-password',
    'two-factor'
  ]).default('email-verification')
});
