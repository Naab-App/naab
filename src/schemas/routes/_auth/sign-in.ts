import { z } from 'zod';

export const signInSearchSchema = z.object({
  oauth: z.literal('google').optional(),
  error: z.string().optional(),
  error_description: z.string().optional()
});

export type SignInSearch = z.infer<typeof signInSearchSchema>;
