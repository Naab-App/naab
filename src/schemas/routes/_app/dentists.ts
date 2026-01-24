import { z } from 'zod';

export const dentistsSearchSchema = z.object({
  tab: z.string().optional()
});

export type DentistsSearch = z.infer<typeof dentistsSearchSchema>;
