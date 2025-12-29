import { queryOptions } from '@tanstack/react-query';

import { clinicsKeys } from './keys';
import { getActiveClinicMemberRoleFn } from './requests';

export function activeClinicMemberRoleQueryOptions() {
  return queryOptions({
    queryKey: clinicsKeys.activeMemberRole,
    queryFn: getActiveClinicMemberRoleFn
  });
}
