import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const allergiesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'danger', 'normal']),
  filters: optionalStringSearchParam,
  editId: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});

export type AllergiesSearch = ReturnType<typeof allergiesSearchSchema>;
export type AllergyTabFilter = NonNullable<AllergiesSearch['tab']>;
