import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
type ReadCtx = QueryCtx | MutationCtx;
export declare function getSystemRoleIdByName(ctx: ReadCtx, roleName: string): Promise<Id<'roles'>>;
export declare function loadRoleForClinic(ctx: ReadCtx, clinicId: Id<'clinics'>, roleId: Id<'roles'>): Promise<Doc<'roles'>>;
export {};
