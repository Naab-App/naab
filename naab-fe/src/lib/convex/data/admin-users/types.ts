import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type AdminUserResponse = FunctionReturnType<typeof api.adminUsers.get>;
export type AdminUserListResponse = FunctionReturnType<
  typeof api.adminUsers.list
>;
export type AdminUserListItem = AdminUserListResponse['data'][number];
export type CurrentImpersonationResponse = FunctionReturnType<
  typeof api.adminUsers.getCurrentImpersonation
>;

export type ArchiveAdminUserRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.adminUsers.archive>
>;
export type ArchiveAdminUserResponse = FunctionReturnType<
  typeof api.adminUsers.archive
>;
export type CreateAdminUserImpersonationTicketRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.adminUsers.createImpersonationTicket>
>;
export type CreateAdminUserImpersonationTicketResponse = FunctionReturnType<
  typeof api.adminUsers.createImpersonationTicket
>;
export type SetAdminUserSuperAdminStatusRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.adminUsers.setSuperAdminStatus>
>;
export type SetAdminUserSuperAdminStatusResponse = FunctionReturnType<
  typeof api.adminUsers.setSuperAdminStatus
>;

export type CreateVerifiedPasswordUserRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.adminUsers.createVerifiedPasswordUser>
>;
export type CreateVerifiedPasswordUserResponse = FunctionReturnType<
  typeof api.adminUsers.createVerifiedPasswordUser
>;

export type GetAdminUserQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.adminUsers.get>
>;
export type GetAdminUsersQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.adminUsers.list>
>;
export type AdminUserSortBy = NonNullable<GetAdminUsersQueryParams['sortBy']>;

export type AdminUserClinicListResponse = FunctionReturnType<
  typeof api.adminUsers.listClinicsForUser
>;
export type AdminUserClinicListItem = AdminUserClinicListResponse[number];
export type GetAdminUserClinicsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.adminUsers.listClinicsForUser>
>;

export interface AdminUsersQueryOptions {
  enabled?: boolean;
}
