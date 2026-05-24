import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const adminUsersSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'old', 'new']),
  filters: optionalStringSearchParam
});

export type AdminUsersTabFilter = NonNullable<
  ReturnType<typeof adminUsersSearchSchema>['tab']
>;
