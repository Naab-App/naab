import type { Permission } from '@/constants/core/permissions';

export type PermissionRequirement =
  | { permission: Permission }
  | { anyOf: readonly Permission[] }
  | { allOf: readonly Permission[] }
  /** True if ANY inner group is fully satisfied (each group is AND-of permissions). */
  | { satisfyAnyGroup: readonly (readonly Permission[])[] };

export type RowPermissionRequirement<TData> =
  | PermissionRequirement
  | ((row: TData) => PermissionRequirement | null | undefined);

export interface PermissionProtectedAction {
  permission?: PermissionRequirement;
}

export interface RowPermissionProtectedAction<
  TData
> extends PermissionProtectedAction {
  rowPermission?: RowPermissionRequirement<TData>;
}
