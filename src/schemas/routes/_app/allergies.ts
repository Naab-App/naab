import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const allergiesSearchSchema = z.object({
  tab: optionalEnumSearchParam(['all', 'danger', 'normal']),
  filters: optionalStringSearchParam,
  editId: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});

export type AllergiesSearch = z.infer<typeof allergiesSearchSchema>;
export type AllergyTabFilter = NonNullable<AllergiesSearch['tab']>;
