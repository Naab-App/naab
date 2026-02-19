import { z } from 'zod';

export const prescriptionsSearchSchema = z.object({
  tab: z.enum(['all', 'active', 'completed', 'cancelled']).optional()
});

export type PrescriptionsSearch = z.infer<typeof prescriptionsSearchSchema>;
export type PrescriptionTabFilter = NonNullable<PrescriptionsSearch['tab']>;
