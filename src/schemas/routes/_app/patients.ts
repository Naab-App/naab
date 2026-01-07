import { z } from 'zod';

export const patientsSearchSchema = z.object({
  tab: z.enum(['all', 'active', 'inactive']).optional()
});

export type PatientsSearch = z.infer<typeof patientsSearchSchema>;
