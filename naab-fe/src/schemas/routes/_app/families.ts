import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const FAMILY_TAB_FILTER_VALUES = [
  'all',
  'outstanding',
  'upcoming',
  'noMembers'
] as const;

export type FamilyTabFilter = (typeof FAMILY_TAB_FILTER_VALUES)[number];

export const familiesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(FAMILY_TAB_FILTER_VALUES),
  filters: optionalString
});
