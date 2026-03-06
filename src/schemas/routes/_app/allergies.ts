import { z } from 'zod';

export const allergiesSearchSchema = z.object({
  tab: z.enum(['all', 'danger', 'normal']).optional(),
  filters: z.string().optional(),
  editId: z.string().optional(),
  highlightId: z.string().optional()
});

export type AllergiesSearch = z.infer<typeof allergiesSearchSchema>;
export type AllergyTabFilter = NonNullable<AllergiesSearch['tab']>;
