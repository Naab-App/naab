import { z } from 'zod';

export const verifyOtpSearchSchema = z.object({
  email: z.string().email().optional(),
  type: z
    .enum(['email-verification', 'reset-password', 'two-factor'])
    .optional()
    .default('email-verification'),
  invitationId: z.string().optional()
});

export type VerifyOtpSearch = z.infer<typeof verifyOtpSearchSchema>;
