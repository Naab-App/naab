import { z } from 'zod';

export const signUpSearchSchema = z.object({
  invitationId: z.string().optional(),
  error: z.string().optional(),
  error_description: z.string().optional()
});

export type SignUpSearch = z.infer<typeof signUpSearchSchema>;

