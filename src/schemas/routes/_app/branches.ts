import { z } from 'zod';

export const branchesSearchSchema = z.object({
  tab: z.enum(['all', 'active', 'inactive']).optional(),
  filters: z.string().optional(),
  editId: z.string().optional(),
  highlightId: z.string().optional()
});

export type BranchesSearch = z.infer<typeof branchesSearchSchema>;
