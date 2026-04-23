import {
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';
import { z } from 'zod';

export const staffSearchSchema = z.object({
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

export type StaffSearch = z.infer<typeof staffSearchSchema>;
