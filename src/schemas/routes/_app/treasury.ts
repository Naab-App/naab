import { z } from 'zod';

export const treasurySearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions']).optional(),
  filters: z.string().optional()
});
