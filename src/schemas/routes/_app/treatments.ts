import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const treatmentsSearchSchema = z.object({
  tab: optionalEnumSearchParam(['all', 'active', 'inactive']),
  filters: optionalStringSearchParam,
  editId: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});

export type TreatmentsSearch = z.infer<typeof treatmentsSearchSchema>;
export type TreatmentTabFilter = NonNullable<TreatmentsSearch['tab']>;
