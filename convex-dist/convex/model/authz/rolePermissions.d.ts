import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import type { PermissionString } from '../../lib/rbac/constants';
type ReadCtx = QueryCtx | MutationCtx;
type WriteCtx = MutationCtx;
export declare function listRolePermissionNames(ctx: ReadCtx, roleId: Id<'roles'>): Promise<PermissionString[]>;
export declare function replaceRolePermissions(ctx: WriteCtx, roleId: Id<'roles'>, permissionNames: readonly string[]): Promise<void>;
export {};
