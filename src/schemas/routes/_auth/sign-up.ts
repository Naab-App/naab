import { z } from 'zod';

export const signUpSearchSchema = z.object({
  invitationId: z.string().optional()
});

export type SignUpSearch = z.infer<typeof signUpSearchSchema>;

