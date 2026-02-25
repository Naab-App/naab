import { z } from 'zod';

export const reportsSearchSchema = z.object({
  tab: z.enum(['all', 'payments', 'invoices', 'expenses']).optional()
});

export type ReportsSearch = z.infer<typeof reportsSearchSchema>;
