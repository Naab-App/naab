import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import { buildSearchText } from "./searchText";

type ReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db">;


export const DEFAULT_MAIN_BRANCH_CODE = "MAIN";
const DEFAULT_MAIN_BRANCH_FALLBACK_NAME = "Main";

function deriveDefaultBranchName(clinicName: string): string {
  const trimmed = clinicName.trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_MAIN_BRANCH_FALLBACK_NAME;
}

export function normalizeOptionalBranchField(
  value: string | null | undefined,
): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function isActiveClinicBranch(
  branch: Doc<"branches"> | null,
  clinicId: Id<"clinics">,
): branch is Doc<"branches"> {
  return (
    branch !== null &&
    branch.clinicId === clinicId &&
    branch.deletedAt === undefined
  );
}

export function createBranchPublicId(): string {
  return crypto.randomUUID();
}

export function getBranchPublicId(
  branch: Pick<Doc<"branches">, "_id"> & { publicId?: string },
): string {
  return branch.publicId ?? branch._id;
}

export async function findBranchByExternalId(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  branchId: string,
): Promise<Doc<"branches"> | null> {
  const publicIdMatch = await ctx.db
    .query("branches")
    .withIndex("by_public_id", (q) => q.eq("publicId", branchId))
    .unique();

  if (isActiveClinicBranch(publicIdMatch, clinicId)) {
    return publicIdMatch;
  }

  const legacyMatch = await ctx.db.get(branchId as Id<"branches">);
  if (isActiveClinicBranch(legacyMatch, clinicId)) {
    return legacyMatch;
  }

  return null;
}

export async function requireBranchByExternalId(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  branchId: string,
): Promise<Doc<"branches">> {
  const branch = await findBranchByExternalId(ctx, clinicId, branchId);
  if (!branch) {
    throw new AppError(ERROR_CODES.BRANCH_NOT_FOUND);
  }

  return branch;
}

export async function listActiveClinicBranches(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
): Promise<Doc<"branches">[]> {
  const all = await ctx.db
    .query("branches")
    .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
    .collect();
  return all.filter((branch) => branch.deletedAt === undefined);
}


export async function insertDefaultMainBranch(
  ctx: WriteCtx,
  input: {
    clinicId: Id<"clinics">;
    clinicName: string;
    timestamp: number;
  },
): Promise<Id<"branches">> {
  const name = deriveDefaultBranchName(input.clinicName);
  return await ctx.db.insert("branches", {
    clinicId: input.clinicId,
    publicId: createBranchPublicId(),
    name,
    code: DEFAULT_MAIN_BRANCH_CODE,
    searchText: buildSearchText(name, DEFAULT_MAIN_BRANCH_CODE),
    isMain: true,
    createdAt: input.timestamp,
    updatedAt: input.timestamp,
  });
}
