import type { Doc } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
type ReadCtx = QueryCtx | MutationCtx;
export declare function getPermissionByName(ctx: ReadCtx, permissionName: string): Promise<Doc<'permissions'> | null>;
export declare function getPermissionsByNames(ctx: ReadCtx, permissionNames: readonly string[]): Promise<Doc<'permissions'>[]>;
export {};
