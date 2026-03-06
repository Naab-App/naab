import { z } from 'zod';

export const treatmentsSearchSchema = z.object({
  tab: z.enum(['all', 'active', 'inactive']).optional(),
  filters: z.string().optional(),
  editId: z.string().optional(),
  highlightId: z.string().optional()
});

export type TreatmentsSearch = z.infer<typeof treatmentsSearchSchema>;
export type TreatmentTabFilter = NonNullable<TreatmentsSearch['tab']>;
