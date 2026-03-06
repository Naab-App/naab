import { z } from 'zod';

export const prescriptionsSearchSchema = z.object({
  tab: z.enum(['all', 'active', 'completed', 'cancelled']).optional(),
  filters: z.string().optional(),
  editId: z.string().optional(),
  highlightId: z.string().optional()
});

export type PrescriptionsSearch = z.infer<typeof prescriptionsSearchSchema>;
export type PrescriptionTabFilter = NonNullable<PrescriptionsSearch['tab']>;
