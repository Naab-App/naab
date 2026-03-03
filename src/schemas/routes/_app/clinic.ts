import { z } from 'zod';

export const clinicSearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions', 'expenses']).optional(),
  filters: z.string().optional()
});

export type ClinicSearch = z.infer<typeof clinicSearchSchema>;
