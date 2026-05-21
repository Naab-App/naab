import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';
import { STAFF_ROLES } from '@/constants/pages/_app/staff';

export const staffSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', ...STAFF_ROLES]),
  memberId: optionalString,
  filters: optionalString
});

export type StaffSearch = ReturnType<typeof staffSearchSchema>;
