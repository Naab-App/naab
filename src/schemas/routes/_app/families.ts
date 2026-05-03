import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const familiesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam([
    'all',
    'outstanding',
    'upcoming',
    'noMembers'
  ]),
  filters: optionalStringSearchParam
});

export type FamiliesSearch = ReturnType<typeof familiesSearchSchema>;
export type FamilyTabFilter = NonNullable<FamiliesSearch['tab']>;
