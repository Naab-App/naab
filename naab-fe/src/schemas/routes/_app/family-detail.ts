import {
  createSearchValidator,
  optionalEnumSearchParam
} from '@/schemas/common/search-params';

const FAMILY_DETAIL_MEMBER_TAB_VALUES = [
  'all',
  'outstanding',
  'recentVisits'
] as const;

export type FamilyDetailMemberTabFilter =
  (typeof FAMILY_DETAIL_MEMBER_TAB_VALUES)[number];

export type FamilyDetailMemberSpecificTabFilter = Exclude<
  FamilyDetailMemberTabFilter,
  'all'
>;

export const familyDetailSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(FAMILY_DETAIL_MEMBER_TAB_VALUES)
});
