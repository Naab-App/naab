import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator } from "./lib/validators";
import { now } from "./lib/time";
import {
  assertBranchCodeAvailable,
  assertBranchNameAvailable,
  buildBranchSearchText,
  createBranchPublicId,
  listBranchDtos,
  normalizeOptionalBranchField,
  queryBranchListPage,
  requireBranchByExternalId,
  toBranchDto,
} from "./model/branches";

const listSortByValidator = v.union(
  v.literal("name"),
  v.literal("phone"),
  v.literal("address"),
  v.literal("createdAt"),
);

export const list = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.BRANCHES_READ);
    return await listBranchDtos(ctx, ctx.clinicId);
  },
});

export const listPage = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(listSortByValidator),
    sortOrder: v.optional(sortOrderValidator),
    isActive: v.optional(v.boolean()),
    isMain: v.optional(v.boolean()),
    hasInformation: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.BRANCHES_READ);
    return await queryBranchListPage(ctx, ctx.clinicId, args);
  },
});

export const get = clinicQuery({
  args: {
    branchId: v.string(),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.BRANCHES_READ);
    const branch = await requireBranchByExternalId(
      ctx,
      ctx.clinicId,
      args.branchId,
    );
    return toBranchDto(branch);
  },
});

export const create = clinicMutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.BRANCHES_CREATE);

    const name = args.name.trim();
    const code = args.code.trim();
    if (name.length === 0 || code.length === 0) {
      throw new AppError(ERROR_CODES.BRANCH_NOT_FOUND);
    }

    await assertBranchNameAvailable(ctx, ctx.clinicId, name);
    await assertBranchCodeAvailable(ctx, ctx.clinicId, code);

    const fields = {
      name,
      code,
      phone: normalizeOptionalBranchField(args.phone),
      email: normalizeOptionalBranchField(args.email),
      address: normalizeOptionalBranchField(args.address),
      city: normalizeOptionalBranchField(args.city),
      state: normalizeOptionalBranchField(args.state),
      postalCode: normalizeOptionalBranchField(args.postalCode),
      country: normalizeOptionalBranchField(args.country),
    };
    const timestamp = now();
    const branchId = await ctx.db.insert("branches", {
      clinicId: ctx.clinicId,
      publicId: createBranchPublicId(),
      ...fields,
      searchText: buildBranchSearchText(fields),
      isMain: args.isMain ?? false,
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

export const update = clinicMutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.BRANCHES_UPDATE);
    const branch = await requireBranchByExternalId(
      ctx,
      ctx.clinicId,
      args.branchId,
    );
    const patch: Partial<Doc<"branches">> = { updatedAt: now() };

    if (args.name !== undefined) {
      const nextName = args.name.trim();
      if (nextName !== branch.name) {
        await assertBranchNameAvailable(
          ctx,
          ctx.clinicId,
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
          ctx.clinicId,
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

    patch.searchText = buildBranchSearchText({ ...branch, ...patch });
    await ctx.db.patch(branch._id, patch);

    const refreshed = await ctx.db.get(branch._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.BRANCH_NOT_FOUND);
    }

    return toBranchDto(refreshed);
  },
});
