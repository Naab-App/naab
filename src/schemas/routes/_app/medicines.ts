import { z } from 'zod';

export const medicinesSearchSchema = z.object({
  tab: z.enum(['all', 'single', 'multiple']).optional(),
  filters: z.string().optional(),
  editId: z.string().optional(),
  highlightId: z.string().optional()
});

export type MedicinesSearch = z.infer<typeof medicinesSearchSchema>;
export type MedicineTabFilter = NonNullable<MedicinesSearch['tab']>;
