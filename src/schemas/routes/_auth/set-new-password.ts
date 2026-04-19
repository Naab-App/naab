import { z } from 'zod';

export const setNewPasswordSearchSchema = z.object({
  email: z.string().email().optional(),
  otp: z.string().optional()
});
