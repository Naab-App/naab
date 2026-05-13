import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type StaffListResponse = FunctionReturnType<
  typeof api.clinicMembers.list
>;
export type StaffMemberRow = StaffListResponse[number];
export type StaffMemberUser = NonNullable<StaffMemberRow['user']>;

export type StaffContextResponse = FunctionReturnType<
  typeof api.clinicMembers.getContext
>;

export type InviteStaffMemberRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.clinicMembers.invite>
>;
export type InviteStaffMemberOptimisticRequest = InviteStaffMemberRequest & {
  roleName?: string | null;
  userName?: string | null;
  userImage?: string | null;
};
export type InviteStaffMemberResponse = FunctionReturnType<
  typeof api.clinicMembers.invite
>;

export type UpdateStaffRoleRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.clinicMembers.updateRole>>,
  'memberId'
>;
export type UpdateStaffRoleOptimisticRequest = UpdateStaffRoleRequest & {
  roleName?: string | null;
};
export type UpdateStaffRoleResponse = FunctionReturnType<
  typeof api.clinicMembers.updateRole
>;

export type RemoveStaffMemberResponse = FunctionReturnType<
  typeof api.clinicMembers.remove
>;
export type CancelStaffInviteResponse = FunctionReturnType<
  typeof api.clinicMembers.cancelInvite
>;

export type StaffGroupedPermissionsResponse = FunctionReturnType<
  typeof api.memberPermissions.getGrouped
>;
export type StaffPermissionGroup =
  StaffGroupedPermissionsResponse['groups'][number];
export type StaffPermissionItem = StaffPermissionGroup['permissions'][number];

export type StaffMemberPermissionsResponse = FunctionReturnType<
  typeof api.memberPermissions.getMember
>;
export type SetStaffMemberPermissionsRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.memberPermissions.setMember>>,
  'memberId'
>;
export type SetStaffMemberPermissionsResponse = FunctionReturnType<
  typeof api.memberPermissions.setMember
>;

export type GetStaffMembersQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.clinicMembers.list>
>;
export type GetStaffContextQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.clinicMembers.getContext>
>;
export type GetStaffPermissionGroupsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.memberPermissions.getGrouped>
>;

export type StaffSortBy =
  | 'commissionRate'
  | 'createdAt'
  | 'email'
  | 'name'
  | 'role';

export interface StaffQueryOptions {
  enabled?: boolean;
}
