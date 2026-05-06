import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
type ReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db">;
export declare const DEFAULT_MAIN_BRANCH_CODE = "MAIN";
export declare function normalizeOptionalBranchField(value: string | null | undefined): string | undefined;
export declare function createBranchPublicId(): string;
export declare function getBranchPublicId(branch: Pick<Doc<"branches">, "_id"> & {
    publicId?: string;
}): string;
export declare function findBranchByExternalId(ctx: ReadCtx, clinicId: Id<"clinics">, branchId: string): Promise<Doc<"branches"> | null>;
export declare function requireBranchByExternalId(ctx: ReadCtx, clinicId: Id<"clinics">, branchId: string): Promise<Doc<"branches">>;
export declare function listActiveClinicBranches(ctx: ReadCtx, clinicId: Id<"clinics">): Promise<Doc<"branches">[]>;
export declare function insertDefaultMainBranch(ctx: WriteCtx, input: {
    clinicId: Id<"clinics">;
    clinicName: string;
    timestamp: number;
}): Promise<Id<"branches">>;
export {};
