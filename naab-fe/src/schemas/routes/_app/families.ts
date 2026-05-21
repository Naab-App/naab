import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const familiesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'outstanding', 'upcoming', 'noMembers']),
  filters: optionalString
});

export type FamilyTabFilter = NonNullable<
  ReturnType<typeof familiesSearchSchema>['tab']
>;
