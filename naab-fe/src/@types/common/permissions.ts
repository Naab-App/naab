import type { Permission } from '@/constants/core/permissions';

export type PermissionRequirement =
  | { permission: Permission }
  | { anyOf: readonly Permission[] }
  | { allOf: readonly Permission[] }
  | { satisfyAnyGroup: readonly (readonly Permission[])[] };

export type RowPermissionRequirement<TData> =
  | PermissionRequirement
  | ((row: TData) => PermissionRequirement | null | undefined);
