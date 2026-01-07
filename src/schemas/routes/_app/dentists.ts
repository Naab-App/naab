import { z } from 'zod';

export const dentistsSearchSchema = z.object({
  tab: z.enum(['all', 'full-time', 'part-time']).optional()
});

export type DentistsSearch = z.infer<typeof dentistsSearchSchema>;
