import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const allergiesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'danger', 'normal']),
  filters: optionalString,
  editId: optionalString,
  highlightId: optionalString
});

export type AllergyTabFilter = NonNullable<
  ReturnType<typeof allergiesSearchSchema>['tab']
>;
