import { z } from 'zod';

export const verifyEmailSearchSchema = z.object({
  email: z.string().email().optional(),
  invitationId: z.string().optional()
});

export type VerifyEmailSearch = z.infer<typeof verifyEmailSearchSchema>;
