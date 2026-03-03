import { z } from 'zod';

export const staffSearchSchema = z.object({
  tab: z
    .enum(['all', 'owner', 'admin', 'dentist', 'receptionist', 'member'])
    .optional(),
  memberId: z.string().optional(),
  filters: z.string().optional()
});

export type StaffSearch = z.infer<typeof staffSearchSchema>;
