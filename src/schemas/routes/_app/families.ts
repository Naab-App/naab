import { z } from 'zod';

export const familiesSearchSchema = z.object({
  tab: z.enum(['all', 'single', 'multiple']).optional(),
  filters: z.string().optional()
});

export type FamiliesSearch = z.infer<typeof familiesSearchSchema>;
export type FamilyTabFilter = NonNullable<FamiliesSearch['tab']>;
