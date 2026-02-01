import { queryOptions } from '@tanstack/react-query';

import { clinicsKeys } from './keys';
import {
  getActiveClinicMemberRoleFn,
  getClinicsWithOwnerFn,
  listClinicMembersFn,
  listClinicStaffFn,
  listUserInvitationsFn
} from './requests';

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

export function clinicsWithOwnerQueryOptions() {
  return queryOptions({
    queryKey: clinicsKeys.listWithOwner(),
    queryFn: getClinicsWithOwnerFn
  });
}

export function userInvitationsQueryOptions() {
  return queryOptions({
    queryKey: clinicsKeys.userInvitations,
    queryFn: listUserInvitationsFn
  });
}

export function clinicStaffListQueryOptions(search?: string) {
  return queryOptions({
    queryKey: clinicsKeys.staffList(search),
    queryFn: () => listClinicStaffFn(search ? { search } : undefined)
  });
}
