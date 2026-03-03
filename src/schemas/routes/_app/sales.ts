import { z } from 'zod';

export const salesSearchSchema = z.object({
  tab: z
    .enum([
      'all',
      'draft',
      'pending',
      'partial',
      'paid',
      'overdue',
      'cancelled'
    ])
    .default('all'),
  filters: z.string().optional()
});

export type SalesSearch = z.infer<typeof salesSearchSchema>;
