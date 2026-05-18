import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  authedMutation,
  authedQuery,
  requireClinicPermission,
} from "./functions";
import type { BackendFilterRule } from "./lib/listing";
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
  type ListMeta,
  type SortOrder,
} from "./lib/listing";
import { AppError, ERROR_CODES } from "./lib/errors";
import { PERMISSIONS } from "./lib/rbac/constants";
import { cascadeArchiveBranch } from "./model/cascade/branches";
import { loadMemberContext } from "./model/authz/memberContext";
import { now } from "./model/clinical/common";
import {
  createBranchPublicId,
  getBranchPublicId,
  normalizeOptionalBranchField,
  requireBranchByExternalId,
} from "./model/branches";
import {
  buildSearchText,
  normalizeSearchTerm,
  searchTextIncludes,
} from "./model/searchText";

type BranchReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type BranchAccessCtx = (QueryCtx | MutationCtx) & {
  currentUser: Doc<"users">;
  userId: Id<"users">;
};

function toIsoString(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

function toTimestamp(value: string): number {
  return Date.parse(value);
}

async function requireBranchAccess(
  ctx: BranchAccessCtx,
  inputClinicId?: Id<"clinics">,
) {
  const clinicId = inputClinicId ?? ctx.currentUser.activeClinicId;
  if (!clinicId) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  const memberContext = await loadMemberContext(ctx, ctx.userId, clinicId);
  if (!memberContext) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  return {
    clinicId,
    ...memberContext,
  };
}

function toBranchDto(branch: Doc<"branches">) {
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
    createdAt: toIsoString(branch.createdAt),
    updatedAt: toIsoString(branch.updatedAt),
  };
}

export type BranchDto = ReturnType<typeof toBranchDto>;

function buildBranchSearchText(branch: {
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

type BranchSortBy = "name" | "phone" | "address" | "isActive" | "createdAt";

interface BranchListResponse {
  data: BranchDto[];
  meta: ListMeta;
}

const listSortByValidator = v.union(
  v.literal("name"),
  v.literal("phone"),
  v.literal("address"),
  v.literal("isActive"),
  v.literal("createdAt"),
);

const listSortOrderValidator = v.union(v.literal("asc"), v.literal("desc"));

function matchesSearch(branch: BranchDto, search: string | undefined): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  return searchTextIncludes(
    [
      branch.name,
      branch.code,
      branch.phone ?? "",
      branch.address ?? "",
      branch.email ?? "",
      branch.city ?? "",
    ].join(" "),
    needle,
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
    return sortOrder === "asc"
      ? toTimestamp(left.createdAt) - toTimestamp(right.createdAt)
      : toTimestamp(right.createdAt) - toTimestamp(left.createdAt);
  }

  switch (sortBy) {
    case "isActive": {
      const diff = Number(left.isActive) - Number(right.isActive);
      return sortOrder === "asc" ? diff : -diff;
    }
    case "phone":
      return compareStrings(left.phone ?? "", right.phone ?? "", sortOrder);
    case "address":
      return compareStrings(left.address ?? "", right.address ?? "", sortOrder);
    case "name":
      return compareStrings(left.name, right.name, sortOrder);
    case "createdAt":
    default: {
      const diff = toTimestamp(left.createdAt) - toTimestamp(right.createdAt);
      return sortOrder === "asc" ? diff : -diff;
    }
  }
}

function matchesBranchRule(
  branch: BranchDto,
  rule: BackendFilterRule,
): boolean {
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
    case "isActive":
      return matchesBooleanRule(branch.isActive, rule.operator, rule.value);
    case "isMain":
      return matchesBooleanRule(branch.isMain, rule.operator, rule.value);
    case "createdAt":
      return matchesDateRule(
        new Date(branch.createdAt).toISOString(),
        rule.operator,
        rule.value,
      );
    default:
      return true;
  }
}

async function assertBranchNameAvailable(
  ctx: BranchReadCtx,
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

async function assertBranchCodeAvailable(
  ctx: BranchReadCtx,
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

async function enforceMinimumOneActiveBranch(
  ctx: BranchReadCtx,
  branch: Doc<"branches">,
): Promise<void> {
  const allClinicBranches = await ctx.db
    .query("branches")
    .withIndex("by_clinic", (q) => q.eq("clinicId", branch.clinicId))
    .collect();

  const activeBranches = allClinicBranches.filter(
    (candidate) => candidate.deletedAt === undefined,
  );

  if (activeBranches.length <= 1) {
    throw new AppError(ERROR_CODES.BRANCH_DELETE_LAST_ONLY);
  }
}

async function enforceLastActiveMainBranchGuard(
  ctx: BranchReadCtx,
  branch: Doc<"branches">,
): Promise<void> {
  const allClinicBranches = await ctx.db
    .query("branches")
    .withIndex("by_clinic", (q) => q.eq("clinicId", branch.clinicId))
    .collect();

  const activeMainBranches = allClinicBranches.filter(
    (candidate) => candidate.isMain && candidate.deletedAt === undefined,
  );

  if (activeMainBranches.length <= 1) {
    throw new AppError(ERROR_CODES.BRANCH_DELETE_MAIN_ONLY);
  }
}

async function listBranchCandidates(
  ctx: BranchReadCtx,
  clinicId: Id<"clinics">,
  search: string | undefined,
  includeInactive: boolean | undefined,
) {
  const searchTerm = normalizeSearchTerm(search);
  if (!searchTerm) {
    return await ctx.db
      .query("branches")
      .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
      .collect();
  }

  if (includeInactive) {
    return await ctx.db
      .query("branches")
      .withSearchIndex("search_text", (q) =>
        q.search("searchText", searchTerm).eq("clinicId", clinicId),
      )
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

export const list = authedQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const access = await requireBranchAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.BRANCHES_READ);
    const branches = await ctx.db
      .query("branches")
      .withIndex("by_clinic", (q) => q.eq("clinicId", access.clinicId))
      .collect();

    const visible = args.includeInactive
      ? branches
      : branches.filter((branch) => branch.deletedAt === undefined);

    return visible
      .map(toBranchDto)
      .sort((a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt));
  },
});

export const listPage = authedQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    includeInactive: v.optional(v.boolean()),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(listSortByValidator),
    sortOrder: v.optional(listSortOrderValidator),
    isActive: v.optional(v.boolean()),
    isMain: v.optional(v.boolean()),
    hasInformation: v.optional(v.boolean()),
  },
  handler: async (ctx, args): Promise<BranchListResponse> => {
    const access = await requireBranchAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.BRANCHES_READ);
    const page = clampPage(args.page);
    const sortOrder = args.sortOrder ?? "desc";
    const filterNode = parseFilterNode(args.filter);
    const searchTerm = normalizeSearchTerm(args.search);
    const branches = await listBranchCandidates(
      ctx,
      access.clinicId,
      args.search,
      args.includeInactive,
    );

    const visible = args.includeInactive
      ? branches
      : branches.filter((branch) => branch.deletedAt === undefined);
    const filtered = visible
      .map(toBranchDto)
      .filter(
        (branch) =>
          (searchTerm !== null || matchesSearch(branch, args.search)) &&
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
  },
});

export const get = authedQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    branchId: v.string(),
  },
  handler: async (ctx, args) => {
    const access = await requireBranchAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.BRANCHES_READ);
    const branch = await requireBranchByExternalId(
      ctx,
      access.clinicId,
      args.branchId,
    );
    return toBranchDto(branch);
  },
});

export const create = authedMutation({
  args: {
    clinicId: v.optional(v.id("clinics")),
    name: v.string(),
    code: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    postalCode: v.optional(v.string()),
    country: v.optional(v.string()),
    isMain: v.optional(v.boolean()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const access = await requireBranchAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.BRANCHES_CREATE);

    const name = args.name.trim();
    const code = args.code.trim();
    if (name.length === 0 || code.length === 0) {
      throw new AppError(ERROR_CODES.BRANCH_NOT_FOUND);
    }

    await assertBranchNameAvailable(ctx, access.clinicId, name);
    await assertBranchCodeAvailable(ctx, access.clinicId, code);

    const timestamp = now();
    const branchId = await ctx.db.insert("branches", {
      clinicId: access.clinicId,
      publicId: createBranchPublicId(),
      name,
      code,
      phone: normalizeOptionalBranchField(args.phone),
      email: normalizeOptionalBranchField(args.email),
      address: normalizeOptionalBranchField(args.address),
      city: normalizeOptionalBranchField(args.city),
      state: normalizeOptionalBranchField(args.state),
      postalCode: normalizeOptionalBranchField(args.postalCode),
      country: normalizeOptionalBranchField(args.country),
      searchText: buildBranchSearchText({
        name,
        code,
        phone: normalizeOptionalBranchField(args.phone),
        email: normalizeOptionalBranchField(args.email),
        address: normalizeOptionalBranchField(args.address),
        city: normalizeOptionalBranchField(args.city),
        state: normalizeOptionalBranchField(args.state),
        postalCode: normalizeOptionalBranchField(args.postalCode),
        country: normalizeOptionalBranchField(args.country),
      }),
      isMain: args.isMain ?? false,
      deletedAt: args.isActive === false ? timestamp : undefined,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    const branch = await ctx.db.get(branchId);
    if (!branch) {
      throw new AppError(ERROR_CODES.BRANCH_NOT_FOUND);
    }

    return toBranchDto(branch);
  },
});

export const update = authedMutation({
  args: {
    clinicId: v.optional(v.id("clinics")),
    branchId: v.string(),
    name: v.optional(v.string()),
    code: v.optional(v.string()),
    phone: v.optional(v.union(v.string(), v.null())),
    email: v.optional(v.union(v.string(), v.null())),
    address: v.optional(v.union(v.string(), v.null())),
    city: v.optional(v.union(v.string(), v.null())),
    state: v.optional(v.union(v.string(), v.null())),
    postalCode: v.optional(v.union(v.string(), v.null())),
    country: v.optional(v.union(v.string(), v.null())),
    isMain: v.optional(v.boolean()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const access = await requireBranchAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.BRANCHES_UPDATE);
    const branch = await requireBranchByExternalId(
      ctx,
      access.clinicId,
      args.branchId,
    );
    const timestamp = now();

    const patch: Partial<Doc<"branches">> = { updatedAt: timestamp };

    if (args.name !== undefined) {
      const nextName = args.name.trim();
      if (nextName !== branch.name) {
        await assertBranchNameAvailable(
          ctx,
          access.clinicId,
          nextName,
          branch._id,
        );
      }
      patch.name = nextName;
    }

    if (args.code !== undefined) {
      const nextCode = args.code.trim();
      if (nextCode !== branch.code) {
        await assertBranchCodeAvailable(
          ctx,
          access.clinicId,
          nextCode,
          branch._id,
        );
      }
      patch.code = nextCode;
    }

    if (args.phone !== undefined) {
      patch.phone = normalizeOptionalBranchField(args.phone);
    }
    if (args.email !== undefined) {
      patch.email = normalizeOptionalBranchField(args.email);
    }
    if (args.address !== undefined) {
      patch.address = normalizeOptionalBranchField(args.address);
    }
    if (args.city !== undefined) {
      patch.city = normalizeOptionalBranchField(args.city);
    }
    if (args.state !== undefined) {
      patch.state = normalizeOptionalBranchField(args.state);
    }
    if (args.postalCode !== undefined) {
      patch.postalCode = normalizeOptionalBranchField(args.postalCode);
    }
    if (args.country !== undefined) {
      patch.country = normalizeOptionalBranchField(args.country);
    }
    if (args.isMain !== undefined) {
      patch.isMain = args.isMain;
    }

    if (args.isActive !== undefined) {
      if (args.isActive === false) {
        if (branch.deletedAt === undefined) {
          await enforceMinimumOneActiveBranch(ctx, branch);
        }
        if (branch.isMain) {
          await enforceLastActiveMainBranchGuard(ctx, branch);
        }
        await cascadeArchiveBranch(ctx, access.clinicId, branch._id);
        const refreshed = await ctx.db.get(branch._id);
        return refreshed ? toBranchDto(refreshed) : toBranchDto(branch);
      }

      if (branch.deletedAt !== undefined) {
        patch.deletedAt = undefined;
      }
    }

    patch.searchText = buildBranchSearchText({ ...branch, ...patch });
    await ctx.db.patch(branch._id, patch);

    const refreshed = await ctx.db.get(branch._id);
    return refreshed ? toBranchDto(refreshed) : toBranchDto(branch);
  },
});

export const remove = authedMutation({
  args: {
    clinicId: v.optional(v.id("clinics")),
    branchId: v.string(),
  },
  handler: async (ctx, args) => {
    const access = await requireBranchAccess(ctx, args.clinicId);
    requireClinicPermission(access, PERMISSIONS.BRANCHES_DELETE);
    const branch = await requireBranchByExternalId(
      ctx,
      access.clinicId,
      args.branchId,
    );

    await enforceMinimumOneActiveBranch(ctx, branch);

    if (branch.isMain) {
      await enforceLastActiveMainBranchGuard(ctx, branch);
    }

    await cascadeArchiveBranch(ctx, access.clinicId, branch._id);

    return { branchId: getBranchPublicId(branch) };
  },
});
