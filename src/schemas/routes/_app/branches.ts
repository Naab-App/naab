import { z } from 'zod';

export const branchesSearchSchema = z.object({
  tab: z.enum(['all', 'active', 'inactive']).optional()
});

export type BranchesSearch = z.infer<typeof branchesSearchSchema>;
