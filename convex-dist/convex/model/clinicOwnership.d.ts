import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
export declare function transferClinicOwnership(ctx: MutationCtx, args: {
    clinicId: Id<'clinics'>;
    currentOwnerId: Id<'users'>;
    newOwnerId: Id<'users'>;
}): Promise<{
    clinicId: Id<"clinics">;
    previousOwnerMemberId: import("convex/values").GenericId<"clinicMembers">;
    newOwnerMemberId: import("convex/values").GenericId<"clinicMembers">;
    transferredAt: number;
}>;
