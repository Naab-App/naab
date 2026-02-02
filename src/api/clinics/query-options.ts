import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';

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
  staffList: (search?: string) =>
    tanstackQueryOptions({
      queryKey: keys.staffList(search),
      queryFn: () => functions.listClinicStaff(search ? { search } : undefined)
    })
};

export const activeClinicQueryOptions = queryOptions.active;
export const activeClinicMemberRoleQueryOptions = queryOptions.activeMemberRole;
export const clinicMembersListQueryOptions = queryOptions.membersList;
export const clinicsWithOwnerQueryOptions = queryOptions.withOwner;
export const userInvitationsQueryOptions = queryOptions.userInvitations;
export const clinicStaffListQueryOptions = queryOptions.staffList;
