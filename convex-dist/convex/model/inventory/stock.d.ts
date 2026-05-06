import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;
export declare function getBranchStock(ctx: ReadCtx, branchId: Id<'branches'>, stockItemId: Id<'stockItems'>): Promise<{
    _id: import("convex/values").GenericId<"branchStock">;
    _creationTime: number;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    branchId: import("convex/values").GenericId<"branches">;
    stockItemId: import("convex/values").GenericId<"stockItems">;
    physicalQuantity: number;
} | null>;
export declare function requireSufficientStock(ctx: ReadCtx, clinicId: Id<'clinics'>, branchId: Id<'branches'>, stockItemId: Id<'stockItems'>, quantity: number): Promise<void>;
export declare function adjustBranchStock(ctx: WriteCtx, clinicId: Id<'clinics'>, branchId: Id<'branches'>, stockItemId: Id<'stockItems'>, delta: number): Promise<import("convex/values").GenericId<"branchStock">>;
export {};
