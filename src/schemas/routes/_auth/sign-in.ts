import { z } from 'zod';

export const signInSearchSchema = z.object({
  invitationId: z.string().optional()
});

export type SignInSearch = z.infer<typeof signInSearchSchema>;

