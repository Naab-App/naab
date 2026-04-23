import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const familiesSearchSchema = z.object({
  tab: optionalEnumSearchParam(['all', 'single', 'multiple']),
  filters: optionalStringSearchParam
});

export type FamiliesSearch = z.infer<typeof familiesSearchSchema>;
export type FamilyTabFilter = NonNullable<FamiliesSearch['tab']>;
