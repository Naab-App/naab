import { z } from 'zod';

export const dentistsSearchSchema = z.object({
  tab: z.enum(['all', 'with_commission', 'without_commission']).optional()
});

export type DentistsSearch = z.infer<typeof dentistsSearchSchema>;
export type DentistTabFilter = NonNullable<DentistsSearch['tab']>;
