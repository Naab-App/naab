import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const medicinesSearchSchema = z.object({
  tab: optionalEnumSearchParam(['all', 'single', 'multiple']),
  filters: optionalStringSearchParam,
  editId: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});

export type MedicinesSearch = z.infer<typeof medicinesSearchSchema>;
export type MedicineTabFilter = NonNullable<MedicinesSearch['tab']>;
