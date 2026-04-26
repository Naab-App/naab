import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const familiesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'single', 'multiple']),
  filters: optionalStringSearchParam
});

export type FamiliesSearch = ReturnType<typeof familiesSearchSchema>;
export type FamilyTabFilter = NonNullable<FamiliesSearch['tab']>;
