import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const ADMIN_USERS_TAB_VALUES = ['all', 'old', 'new'] as const;
export type AdminUsersTabFilter = (typeof ADMIN_USERS_TAB_VALUES)[number];

export const adminUsersSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(ADMIN_USERS_TAB_VALUES),
  filters: optionalStringSearchParam
});

export type AdminUsersSearch = ReturnType<typeof adminUsersSearchSchema>;
