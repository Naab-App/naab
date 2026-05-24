import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import {
  buildMeta,
  clampLimit,
  clampPage,
  compareStrings,
  matchesBooleanRule,
  matchesDateRule,
  matchesFilterNode,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterRule,
  type ListMeta,
  type SortOrder,
} from "../lib/listing";
import { buildSearchText, normalizeSearchTerm } from "./searchText";

type ReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db">;

export const DEFAULT_MAIN_BRANCH_CODE = "MAIN";
const DEFAULT_MAIN_BRANCH_FALLBACK_NAME = "Main";

export type BranchSortBy = "name" | "phone" | "address" | "createdAt";

export interface BranchListPageArgs {
  page?: number;
  limit?: number;
  search?: string;
  filter?: string;
  sortBy?: BranchSortBy;
  sortOrder?: SortOrder;
  isActive?: boolean;
  isMain?: boolean;
  hasInformation?: boolean;
}

export interface BranchListPageResult {
  data: BranchDto[];
  meta: ListMeta;
}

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

export function toBranchDto(branch: Doc<"branches">) {
  return {
    id: getBranchPublicId(branch),
    clinicId: branch.clinicId,
    name: branch.name,
    code: branch.code,
    phone: branch.phone ?? null,
    email: branch.email ?? null,
    address: branch.address ?? null,
    city: branch.city ?? null,
    state: branch.state ?? null,
    postalCode: branch.postalCode ?? null,
    country: branch.country ?? null,
    isMain: branch.isMain,
    isActive: branch.deletedAt === undefined,
    organizationId: String(branch.clinicId),
    createdAt: new Date(branch.createdAt).toISOString(),
    updatedAt: new Date(branch.updatedAt).toISOString(),
  };
}

export type BranchDto = ReturnType<typeof toBranchDto>;

export function buildBranchSearchText(branch: {
  name: string;
  code: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}) {
  return buildSearchText(
    branch.name,
    branch.code,
    branch.phone,
    branch.email,
    branch.address,
    branch.city,
    branch.state,
    branch.postalCode,
    branch.country,
  );
}

function hasBranchInformation(branch: BranchDto): boolean {
  return Boolean(branch.phone?.trim() || branch.address?.trim());
}

function compareBranches(
  left: BranchDto,
  right: BranchDto,
  sortBy: BranchSortBy | undefined,
  sortOrder: SortOrder,
): number {
  if (!sortBy) {
    const diff = Date.parse(left.createdAt) - Date.parse(right.createdAt);
    return sortOrder === "asc" ? diff : -diff;
  }

  switch (sortBy) {
    case "phone":
      return compareStrings(left.phone ?? "", right.phone ?? "", sortOrder);
    case "address":
      return compareStrings(left.address ?? "", right.address ?? "", sortOrder);
    case "name":
      return compareStrings(left.name, right.name, sortOrder);
    case "createdAt":
    default: {
      const diff = Date.parse(left.createdAt) - Date.parse(right.createdAt);
      return sortOrder === "asc" ? diff : -diff;
    }
  }
}

function matchesBranchRule(branch: BranchDto, rule: BackendFilterRule): boolean {
  switch (rule.field) {
    case "name":
      return matchesStringRule(branch.name, rule.operator, rule.value);
    case "code":
      return matchesStringRule(branch.code, rule.operator, rule.value);
    case "phone":
      return matchesStringRule(branch.phone, rule.operator, rule.value);
    case "email":
      return matchesStringRule(branch.email, rule.operator, rule.value);
    case "address":
      return matchesStringRule(branch.address, rule.operator, rule.value);
    case "city":
      return matchesStringRule(branch.city, rule.operator, rule.value);
    case "isMain":
      return matchesBooleanRule(branch.isMain, rule.operator, rule.value);
    case "createdAt":
      return matchesDateRule(branch.createdAt, rule.operator, rule.value);
    default:
      return true;
  }
}

async function listBranchCandidates(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  search: string | undefined,
) {
  const searchTerm = normalizeSearchTerm(search);
  if (!searchTerm) {
    return await ctx.db
      .query("branches")
      .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
      .collect();
  }

  return await ctx.db
    .query("branches")
    .withSearchIndex("search_text", (q) =>
      q
        .search("searchText", searchTerm)
        .eq("clinicId", clinicId)
        .eq("deletedAt", undefined),
    )
    .collect();
}

export async function listBranchDtos(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
): Promise<BranchDto[]> {
  const branches = await listActiveClinicBranches(ctx, clinicId);
  return branches
    .map(toBranchDto)
    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
}

export async function queryBranchListPage(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  args: BranchListPageArgs,
): Promise<BranchListPageResult> {
  const page = clampPage(args.page);
  const sortOrder = args.sortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);
  const branches = await listBranchCandidates(ctx, clinicId, args.search);
  const filtered = branches
    .filter((branch) => branch.deletedAt === undefined)
    .map(toBranchDto)
    .filter(
      (branch) =>
        (args.isActive === undefined || branch.isActive === args.isActive) &&
        (args.isMain === undefined || branch.isMain === args.isMain) &&
        (args.hasInformation === undefined ||
          hasBranchInformation(branch) === args.hasInformation) &&
        matchesFilterNode(branch, filterNode, matchesBranchRule),
    );
  const sorted = [...filtered].sort((left, right) =>
    compareBranches(left, right, args.sortBy, sortOrder),
  );
  const limit =
    args.limit === undefined && args.page === undefined
      ? Math.max(sorted.length, 1)
      : clampLimit(args.limit, 10);
  const offset = (page - 1) * limit;

  return {
    data: sorted.slice(offset, offset + limit),
    meta: buildMeta(filtered.length, page, limit),
  };
}

export async function assertBranchNameAvailable(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  name: string,
  excludeBranchId?: Id<"branches">,
): Promise<void> {
  const existing = await ctx.db
    .query("branches")
    .withIndex("by_clinic_name", (q) =>
      q.eq("clinicId", clinicId).eq("name", name),
    )
    .collect();

  const clash = existing.find(
    (branch) =>
      branch.deletedAt === undefined && branch._id !== excludeBranchId,
  );

  if (clash) {
    throw new AppError(ERROR_CODES.BRANCH_NAME_TAKEN);
  }
}

export async function assertBranchCodeAvailable(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  code: string,
  excludeBranchId?: Id<"branches">,
): Promise<void> {
  const existing = await ctx.db
    .query("branches")
    .withIndex("by_clinic_code", (q) =>
      q.eq("clinicId", clinicId).eq("code", code),
    )
    .collect();

  const clash = existing.find(
    (branch) =>
      branch.deletedAt === undefined && branch._id !== excludeBranchId,
  );

  if (clash) {
    throw new AppError(ERROR_CODES.BRANCH_CODE_TAKEN);
  }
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
