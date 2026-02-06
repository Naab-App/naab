import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { ListClinicStaffParams } from './types';

export const queryOptions = {
  list: () =>
    tanstackQueryOptions({
      queryKey: keys.list(),
      queryFn: functions.getClinics
    }),
  active: () =>
    tanstackQueryOptions({
      queryKey: keys.active,
      queryFn: functions.getActiveClinic
    }),
  activeMemberRole: () =>
    tanstackQueryOptions({
      queryKey: keys.activeMemberRole,
      queryFn: functions.getActiveClinicMemberRole
    }),
  membersList: () =>
    tanstackQueryOptions({
      queryKey: keys.membersList(),
      queryFn: functions.listClinicMembers
    }),
  withOwner: () =>
    tanstackQueryOptions({
      queryKey: keys.listWithOwner(),
      queryFn: functions.getClinicsWithOwner
    }),
  userInvitations: () =>
    tanstackQueryOptions({
      queryKey: keys.userInvitations,
      queryFn: functions.listUserInvitations
    }),
  staffList: (params?: ListClinicStaffParams) =>
    tanstackQueryOptions({
      queryKey: keys.staffList(params),
      queryFn: () => functions.listClinicStaff(params)
    }),
  eligibleOwners: () =>
    tanstackQueryOptions({
      queryKey: keys.eligibleOwners(),
      queryFn: functions.getEligibleOwners
    })
};

export const clinicsListQueryOptions = queryOptions.list;
export const activeClinicQueryOptions = queryOptions.active;
export const activeClinicMemberRoleQueryOptions = queryOptions.activeMemberRole;
export const clinicMembersListQueryOptions = queryOptions.membersList;
export const clinicsWithOwnerQueryOptions = queryOptions.withOwner;
export const userInvitationsQueryOptions = queryOptions.userInvitations;
export const clinicStaffListQueryOptions = queryOptions.staffList;
export const eligibleOwnersQueryOptions = queryOptions.eligibleOwners;
