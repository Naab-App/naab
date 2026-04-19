import { z } from 'zod';

export const signUpSearchSchema = z.object({
  oauth: z.literal('google').optional(),
  error: z.string().optional(),
  error_description: z.string().optional()
});

export type SignUpSearch = z.infer<typeof signUpSearchSchema>;
