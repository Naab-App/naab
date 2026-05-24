import { STAFF_ROLES } from '@/constants/pages/_app/staff';
import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

const STAFF_TAB_FILTER_VALUES = ['all', ...STAFF_ROLES] as const;

export type StaffTabFilter = (typeof STAFF_TAB_FILTER_VALUES)[number];

export const staffSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(STAFF_TAB_FILTER_VALUES),
  memberId: optionalString,
  filters: optionalString
});

export type StaffSearch = ReturnType<typeof staffSearchSchema>;
