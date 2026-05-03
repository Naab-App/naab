import type { Permission } from '@/constants/core/permissions';

export type PermissionRequirement =
  | { permission: Permission }
  | { anyOf: readonly Permission[] }
  | { allOf: readonly Permission[] };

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
