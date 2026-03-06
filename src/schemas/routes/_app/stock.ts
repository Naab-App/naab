import { z } from 'zod';

export const stockSearchSchema = z.object({
  tab: z.enum(['all', 'in_stock', 'low_stock', 'out_of_stock']).optional(),
  category: z.string().optional(),
  vendor: z.string().optional(),
  branchId: z.string().uuid().optional(),
  filters: z.string().optional(),
  highlightId: z.string().optional()
});

export type StockSearch = z.infer<typeof stockSearchSchema>;
