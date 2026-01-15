import { queryOptions } from '@tanstack/react-query';

import { clinicsKeys } from './keys';
import { getActiveClinicMemberRoleFn, listClinicMembersFn } from './requests';

export function activeClinicMemberRoleQueryOptions() {
  return queryOptions({
    queryKey: clinicsKeys.activeMemberRole,
    queryFn: getActiveClinicMemberRoleFn
  });
}

export function clinicMembersListQueryOptions() {
  return queryOptions({
    queryKey: clinicsKeys.membersList(),
    queryFn: listClinicMembersFn
  });
}
