import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const staffSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam([
    'all',
    'owner',
    'admin',
    'dentist',
    'receptionist',
    'member'
  ]),
  memberId: optionalStringSearchParam,
  filters: optionalStringSearchParam
});

export type StaffSearch = ReturnType<typeof staffSearchSchema>;
