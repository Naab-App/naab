import { z } from 'zod';

export const verifyEmailSearchSchema = z.object({
  email: z.string().email().optional()
});
