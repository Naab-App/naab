import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { ListClinicStaffParams } from './types';

export const queryOptions = {
  list: () =>
    tanstackQueryOptions({
      queryKey: keys.list(),
      queryFn: functions.getClinics,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  active: () =>
    tanstackQueryOptions({
      queryKey: keys.active,
      queryFn: functions.getActiveClinic,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  activeMemberRole: () =>
    tanstackQueryOptions({
      queryKey: keys.activeMemberRole,
      queryFn: functions.getActiveClinicMemberRole,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  membersList: () =>
    tanstackQueryOptions({
      queryKey: keys.membersList(),
      queryFn: functions.listClinicMembers,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  withOwner: () =>
    tanstackQueryOptions({
      queryKey: keys.listWithOwner(),
      queryFn: functions.getClinicsWithOwner,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  userInvitations: () =>
    tanstackQueryOptions({
      queryKey: keys.userInvitations,
      queryFn: functions.listUserInvitations,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  staffList: (params?: ListClinicStaffParams) =>
    tanstackQueryOptions({
      queryKey: keys.staffList(params),
      queryFn: () => functions.listClinicStaff(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  eligibleOwners: () =>
    tanstackQueryOptions({
      queryKey: keys.eligibleOwners(),
      queryFn: functions.getEligibleOwners,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  activeCurrencyConversion: () =>
    tanstackQueryOptions({
      queryKey: keys.activeCurrencyConversion,
      queryFn: functions.getActiveCurrencyConversion,
      staleTime: 0,
      gcTime: GC_TIME.SHORT
    }),
  currencyConversionDetail: (conversionId: string) =>
    tanstackQueryOptions({
      queryKey: keys.currencyConversionDetail(conversionId),
      queryFn: () => functions.getCurrencyConversion(conversionId),
      staleTime: 0,
      gcTime: GC_TIME.SHORT,
      enabled: !!conversionId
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
export const activeCurrencyConversionQueryOptions =
  queryOptions.activeCurrencyConversion;
