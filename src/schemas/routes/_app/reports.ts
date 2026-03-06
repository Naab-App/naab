import { z } from 'zod';

export const reportsSearchSchema = z.object({
  tab: z.enum(['all', 'payments', 'invoices', 'expenses']).optional(),
  filters: z.string().optional(),
  highlightId: z.string().optional()
});

export type ReportsSearch = z.infer<typeof reportsSearchSchema>;
