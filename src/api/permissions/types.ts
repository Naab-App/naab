import type { UseQueryOptions } from '@tanstack/react-query';

import type { Permission } from '@/@types/generated/permissions';

export interface MyPermissionsResponse {
  isOwner: boolean;
  role: string;
  permissions: Permission[];
  dentistId: string | null;
}

export interface PermissionItem {
  id: string;
  name: string;
  description: string | null;
  resource: string;
  action: string;
  createdAt: string;
}

export interface PermissionGroup {
  resource: string;
  permissions: PermissionItem[];
}

export interface GroupedPermissionsResponse {
  groups: PermissionGroup[];
}

export interface MemberPermissionsResponse {
  memberId: string;
  role: string;
  hasCustomPermissions: boolean;
  permissions: Permission[];
  rolePermissions: Permission[];
}

export interface SetMemberPermissionsRequest {
  permissionIds: string[];
}

export type PermissionsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
