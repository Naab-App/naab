import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { ListClinicStaffParams } from './types';

export const queryOptions = {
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
    })
};

export const activeClinicQueryOptions = queryOptions.active;
export const activeClinicMemberRoleQueryOptions = queryOptions.activeMemberRole;
export const clinicMembersListQueryOptions = queryOptions.membersList;
export const clinicsWithOwnerQueryOptions = queryOptions.withOwner;
export const userInvitationsQueryOptions = queryOptions.userInvitations;
export const clinicStaffListQueryOptions = queryOptions.staffList;
