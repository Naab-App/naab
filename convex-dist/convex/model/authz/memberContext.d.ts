import type { QueryCtx, MutationCtx } from '../../_generated/server';
import type { Id } from '../../_generated/dataModel';
type ReadCtx = QueryCtx | MutationCtx;
export interface LoadedMemberContext {
    memberId: Id<'clinicMembers'>;
    roleId: Id<'roles'>;
    roleName: string;
    isOwner: boolean;
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
    commissionRate: number | null;
}
export declare function loadMemberContext(ctx: ReadCtx, userId: Id<'users'>, clinicId: Id<'clinics'>): Promise<LoadedMemberContext | null>;
export {};
