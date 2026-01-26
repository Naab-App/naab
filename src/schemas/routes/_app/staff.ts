import { z } from 'zod';

export const staffSearchSchema = z.object({
  tab: z
    .enum(['all', 'owner', 'admin', 'dentist', 'receptionist', 'member'])
    .optional()
});

export type StaffSearch = z.infer<typeof staffSearchSchema>;
