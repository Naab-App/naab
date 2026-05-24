import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import { action } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  activeClinicMutation,
  activeClinicQuery,
  requireClinicPermission,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL,
  buildPresignedPutObjectHeaders,
  presignPutObject,
} from "./lib/s3";
import { buildStockImageKey } from "./lib/s3Keys";
import { sortOrderValidator } from "./lib/validators";
import { requireBranchByExternalId } from "./model/branches";
import { hasAnyPermissionValue } from "@naab/shared/rbac";
import {
  adjustBranchStockForItem,
  branchStocksValidator,
  buildStockDetail,
  createStockItem,
  listBranchStocksForStockItem,
  listPageForClinic,
  performBulkRestock,
  requireStockItemByExternalId,
  setBranchStockQuantity,
  stockPresignResultValidator,
  stockSortByValidator,
  stockStatusValidator,
  updateStockItem,
} from "./model/inventory/stockItems";
import { PERMISSIONS } from "./lib/rbac/constants";

function requireBranchStockEditPermission(ctx: {
  permissions: ReadonlySet<string>;
}) {
  if (
    !hasAnyPermissionValue(ctx.permissions, [
      PERMISSIONS.STOCK_UPDATE,
      PERMISSIONS.STOCK_REFILL,
    ])
  ) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

export const listPageForActiveClinic = activeClinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    branchId: v.optional(v.string()),
    status: v.optional(stockStatusValidator),
    excludeOutOfStock: v.optional(v.string()),
    sortBy: v.optional(stockSortByValidator),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    return await listPageForClinic(ctx, ctx.clinicId, args);
  },
});

export const getForActiveClinic = activeClinicQuery({
  args: {
    stockItemId: v.string(),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    const stockItem = await requireStockItemByExternalId(
      ctx,
      ctx.clinicId,
      args.stockItemId,
    );

    return await buildStockDetail(ctx, ctx.clinicId, stockItem._id);
  },
});

export const getBranchStocksForActiveClinic = activeClinicQuery({
  args: {
    stockItemId: v.string(),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    const stockItem = await requireStockItemByExternalId(
      ctx,
      ctx.clinicId,
      args.stockItemId,
    );

    return await listBranchStocksForStockItem(ctx, ctx.clinicId, stockItem);
  },
});

export const generateUploadUrlForActiveClinic = action({
  args: {
    contentType: v.string(),
  },
  returns: stockPresignResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);
    const { clinicId } = await ctx.runQuery(
      internal.internal.actionContext.requireStockUploadAccess,
      {
        userId,
        authSessionId: authSessionId ?? null,
        clinicIdArg: undefined,
      },
    );
    const key = buildStockImageKey(clinicId, args.contentType);
    const uploadOptions = {
      key,
      contentType: args.contentType,
      cacheControl: IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL,
    };
    const uploadUrl = await presignPutObject(uploadOptions);

    return {
      uploadUrl,
      storageId: key,
      uploadHeaders: buildPresignedPutObjectHeaders(uploadOptions),
    };
  },
});

export const createForActiveClinic = activeClinicMutation({
  args: {
    name: v.string(),
    unit: v.optional(v.union(v.string(), v.null())),
    description: v.optional(v.union(v.string(), v.null())),
    imageStorageId: v.optional(v.union(v.string(), v.null())),
    isActive: v.optional(v.boolean()),
    lowStockThreshold: v.optional(v.number()),
    assetValue: v.optional(v.number()),
    branchStocks: branchStocksValidator,
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_CREATE);
    return await createStockItem(ctx, ctx.clinicId, args);
  },
});

export const updateForActiveClinic = activeClinicMutation({
  args: {
    stockItemId: v.string(),
    name: v.optional(v.string()),
    unit: v.optional(v.union(v.string(), v.null())),
    description: v.optional(v.union(v.string(), v.null())),
    imageStorageId: v.optional(v.union(v.string(), v.null())),
    isActive: v.optional(v.boolean()),
    lowStockThreshold: v.optional(v.number()),
    assetValue: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_UPDATE);
    const stockItem = await requireStockItemByExternalId(
      ctx,
      ctx.clinicId,
      args.stockItemId,
    );

    return await updateStockItem(ctx, ctx.clinicId, stockItem._id, args);
  },
});

export const addBranchStockForActiveClinic = activeClinicMutation({
  args: {
    stockItemId: v.string(),
    branchId: v.string(),
    quantity: v.number(),
  },
  handler: async (ctx, args) => {
    requireBranchStockEditPermission(ctx);
    const [stockItem, branch] = await Promise.all([
      requireStockItemByExternalId(ctx, ctx.clinicId, args.stockItemId),
      requireBranchByExternalId(ctx, ctx.clinicId, args.branchId),
    ]);

    return adjustBranchStockForItem(
      ctx,
      ctx.clinicId,
      stockItem,
      branch,
      args.quantity,
    );
  },
});

export const updateBranchStockForActiveClinic = activeClinicMutation({
  args: {
    stockItemId: v.string(),
    branchId: v.string(),
    quantity: v.number(),
  },
  handler: async (ctx, args) => {
    requireBranchStockEditPermission(ctx);
    const [stockItem, branch] = await Promise.all([
      requireStockItemByExternalId(ctx, ctx.clinicId, args.stockItemId),
      requireBranchByExternalId(ctx, ctx.clinicId, args.branchId),
    ]);

    return setBranchStockQuantity(
      ctx,
      ctx.clinicId,
      stockItem,
      branch,
      args.quantity,
    );
  },
});

export const bulkRestockForActiveClinic = activeClinicMutation({
  args: {
    branchId: v.optional(v.string()),
    allBranches: v.optional(v.boolean()),
    items: v.array(
      v.object({
        stockItemId: v.string(),
        quantity: v.number(),
      }),
    ),
    notes: v.optional(v.string()),
    recordExpense: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    requireBranchStockEditPermission(ctx);
    return await performBulkRestock(ctx, ctx.clinicId, args);
  },
});
