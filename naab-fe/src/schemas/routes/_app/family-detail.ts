import {
  createSearchValidator,
  optionalEnumSearchParam
} from '@/schemas/common/search-params';

export const familyDetailSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'outstanding', 'recentVisits'])
});

export type FamilyDetailMemberTabFilter = NonNullable<
  ReturnType<typeof familyDetailSearchSchema>['tab']
>;
export type FamilyDetailMemberSpecificTabFilter = Exclude<
  FamilyDetailMemberTabFilter,
  'all'
>;
