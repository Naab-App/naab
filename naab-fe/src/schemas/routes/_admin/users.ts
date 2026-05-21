import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

const ADMIN_USERS_TAB_VALUES = ['all', 'old', 'new'] as const;
export type AdminUsersTabFilter = (typeof ADMIN_USERS_TAB_VALUES)[number];

export const adminUsersSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(ADMIN_USERS_TAB_VALUES),
  filters: optionalString
});
