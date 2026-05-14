import {
  createSearchValidator,
  optionalEnumSearchParam
} from '@/schemas/common/search-params';

export const familyDetailSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'outstanding', 'recentVisits'])
});

export type FamilyDetailSearch = ReturnType<typeof familyDetailSearchSchema>;
export type FamilyDetailMemberTabFilter = NonNullable<
  FamilyDetailSearch['tab']
>;
export type FamilyDetailMemberSpecificTabFilter = Exclude<
  FamilyDetailMemberTabFilter,
  'all'
>;
