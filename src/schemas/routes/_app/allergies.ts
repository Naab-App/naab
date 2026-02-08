import { z } from 'zod';

export const allergiesSearchSchema = z.object({
  tab: z.enum(['all', 'danger', 'normal']).optional(),
});

export type AllergiesSearch = z.infer<typeof allergiesSearchSchema>;
export type AllergyTabFilter = NonNullable<AllergiesSearch['tab']>;
