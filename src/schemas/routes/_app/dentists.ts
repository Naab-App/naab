import { z } from 'zod';

export const dentistsSearchSchema = z.object({
  tab: z.enum(['all', 'active', 'pending']).optional()
});

export type DentistsSearch = z.infer<typeof dentistsSearchSchema>;
