import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { action } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  activeClinicMutation,
  activeClinicQuery,
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import type { BackendFilterRule } from "./lib/listing";
import {
  buildMeta,
  clampLimit,
  clampPage,
  compareStrings,
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type ListMeta,
  type SortOrder,
} from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import {
  IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL,
  buildPresignedPutObjectHeaders,
  presignPutObject,
  publicUrlForS3ObjectKey,
} from "./lib/s3";
import { buildStockImageKey } from "./lib/s3Keys";
import { sortOrderValidator } from "./lib/validators";
import { getBranchPublicId, requireBranchByExternalId } from "./model/branches";
import { hasAnyPermission } from "./model/authz/permissions";
import { now } from "./model/clinical/common";
import { requireStockItem } from "./model/clinical/records";
import { adjustBranchStock } from "./model/inventory/stock";
import {
  buildSearchText,
  normalizeSearchTerm,
  searchTextIncludes,
} from "./model/searchText";

type ReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db" | "scheduler">;

type StockStatus = "in_stock" | "low_stock" | "out_of_stock";
type StockSortBy =
  | "name"
  | "quantity"
  | "assetValue"
  | "createdAt"
  | "updatedAt";

interface BranchStockRowDto {
  id: Id<"branchStock">;
  stockItemId: Id<"stockItems">;
  branchId: string;
  branchName: string;
  quantity: number;
  status: StockStatus;
  createdAt: string;
  updatedAt: string;
}

interface StockListItemDto {
  id: Id<"stockItems">;
  organizationId: Id<"clinics">;
  name: string;
  quantity: number;
  totalQuantity: number;
  lowStockThreshold: number;
  status: StockStatus;
  assetValue: string;
  imageStorageId: string | null;
  imageUrl: string | null;
  description: string | null;
  tags: string[] | null;
  createdAt: string;
  updatedAt: string;
}

interface StockDetailDto extends StockListItemDto {
  unit: string | null;
  isActive: boolean;
  branchStocks: BranchStockRowDto[];
}

interface StockListResponse {
  data: StockListItemDto[];
  meta: ListMeta;
}

interface BranchStockListResponse {
  data: BranchStockRowDto[];
}

interface BulkRestockResponse {
  success: boolean;
  updatedCount: number;
  branchId?: string;
  branchIds?: string[];
  allBranches?: boolean;
  expenseId?: Id<"expenses">;
  branchStocks: BranchStockRowDto[];
}

const DEFAULT_LOW_STOCK_THRESHOLD = 5;
const DEFAULT_BULK_RESTOCK_TITLE = "Stock restock";
const ALL_BRANCHES_EXPENSE_SUFFIX = "(all branches)";

const stockSortByValidator = v.union(
  v.literal("name"),
  v.literal("quantity"),
  v.literal("assetValue"),
  v.literal("createdAt"),
  v.literal("updatedAt"),
);

const stockStatusValidator = v.union(
  v.literal("in_stock"),
  v.literal("low_stock"),
  v.literal("out_of_stock"),
);
const branchStocksValidator = v.optional(
  v.array(
    v.object({
      branchId: v.string(),
      quantity: v.number(),
    }),
  ),
);

const stockPresignResultValidator = v.object({
  uploadUrl: v.string(),
  storageId: v.string(),
  uploadHeaders: v.record(v.string(), v.string()),
});

function requireBranchStockEditPermission(ctx: {
  permissions: ReadonlySet<string>;
}) {
  if (
    !hasAnyPermission(ctx.permissions, [
      PERMISSIONS.STOCK_UPDATE,
      PERMISSIONS.STOCK_REFILL,
    ])
  ) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

async function scheduleDeleteStockImage(
  ctx: Pick<MutationCtx, "scheduler">,
  storageId: string | undefined,
) {
  if (!storageId) {
    return;
  }

  await ctx.scheduler.runAfter(0, internal.internal.s3Cleanup.deleteObject, {
    key: storageId,
  });
}

function getImageUrl(storageId: string | undefined): string | null {
  if (!storageId) {
    return null;
  }

  return publicUrlForS3ObjectKey(storageId);
}

function normalizeThreshold(
  item: Pick<Doc<"stockItems">, "lowStockThreshold">,
) {
  return item.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
}

function statusFromQuantity(
  quantity: number,
  lowStockThreshold: number,
): StockStatus {
  if (quantity <= 0) {
    return "out_of_stock";
  }
  if (quantity <= lowStockThreshold) {
    return "low_stock";
  }

  return "in_stock";
}

async function listActiveClinicBranches(
  ctx: Pick<QueryCtx | MutationCtx, "db">,
  clinicId: Id<"clinics">,
): Promise<Doc<"branches">[]> {
  const branches = await ctx.db
    .query("branches")
    .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
    .collect();

  return branches.filter((branch) => branch.deletedAt === undefined);
}

function buildExpenseBranchSnapshot(branches: Doc<"branches">[]) {
  return branches.map((branch) => ({
    branchId: branch._id,
    publicId: getBranchPublicId(branch),
    name: branch.name,
  }));
}

function appendAllBranchesExpenseNote(
  notes: string | undefined,
  branches: Doc<"branches">[],
): string {
  const branchNames = branches
    .map((branch) => branch.name.trim())
    .filter(Boolean)
    .join(", ");
  const allBranchesLine = branchNames
    ? `Branches at restock time: ${branchNames} ${ALL_BRANCHES_EXPENSE_SUFFIX}`
    : `Branches at restock time ${ALL_BRANCHES_EXPENSE_SUFFIX}`;
  const trimmedNotes = notes?.trim();

  return trimmedNotes
    ? `${trimmedNotes}\n\n${allBranchesLine}`
    : allBranchesLine;
}

async function listClinicBranchStock(
  ctx: Pick<QueryCtx | MutationCtx, "db">,
  clinicId: Id<"clinics">,
): Promise<Doc<"branchStock">[]> {
  return await ctx.db
    .query("branchStock")
    .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
    .collect();
}

function aggregateQuantity(
  stockItemId: Id<"stockItems">,
  branchStockRows: Doc<"branchStock">[],
  branchId?: Id<"branches">,
): number {
  return branchStockRows.reduce((sum, row) => {
    if (row.stockItemId !== stockItemId) {
      return sum;
    }
    if (branchId !== undefined && row.branchId !== branchId) {
      return sum;
    }

    return sum + row.physicalQuantity;
  }, 0);
}

function buildBranchMap(branches: Doc<"branches">[]) {
  return new Map(branches.map((branch) => [branch._id, branch]));
}

function toIsoTimestamp(value: number): string {
  return new Date(value).toISOString();
}

function toBranchStockRow(
  row: Doc<"branchStock">,
  branchById: Map<Id<"branches">, Doc<"branches">>,
  lowStockThreshold: number,
): BranchStockRowDto {
  const branch = branchById.get(row.branchId);

  return {
    id: row._id,
    stockItemId: row.stockItemId,
    branchId: branch ? getBranchPublicId(branch) : row.branchId,
    branchName: branch?.name ?? "",
    quantity: row.physicalQuantity,
    status: statusFromQuantity(row.physicalQuantity, lowStockThreshold),
    createdAt: toIsoTimestamp(row.createdAt),
    updatedAt: toIsoTimestamp(row.updatedAt),
  };
}

async function toStockListItem(
  ctx: ReadCtx,
  item: Doc<"stockItems">,
  branchStockRows: Doc<"branchStock">[],
  branchId?: Id<"branches">,
): Promise<StockListItemDto> {
  const quantity = aggregateQuantity(item._id, branchStockRows, branchId);
  const totalQuantity = aggregateQuantity(item._id, branchStockRows);
  const lowStockThreshold = normalizeThreshold(item);

  return {
    id: item._id,
    organizationId: item.clinicId,
    name: item.name,
    quantity,
    totalQuantity,
    lowStockThreshold,
    status: statusFromQuantity(
      branchId === undefined ? totalQuantity : quantity,
      lowStockThreshold,
    ),
    assetValue: String(item.assetValue ?? 0),
    imageStorageId: item.imageStorageId ?? null,
    imageUrl: getImageUrl(item.imageStorageId),
    description: item.description ?? null,
    tags: null,
    createdAt: toIsoTimestamp(item.createdAt),
    updatedAt: toIsoTimestamp(item.updatedAt),
  };
}

async function buildStockDetail(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  stockItemId: Id<"stockItems">,
): Promise<StockDetailDto> {
  const [stockItem, branches, branchStockRows] = await Promise.all([
    requireStockItem(ctx, clinicId, stockItemId),
    listActiveClinicBranches(ctx, clinicId),
    listClinicBranchStock(ctx, clinicId),
  ]);
  const branchById = buildBranchMap(branches);
  const lowStockThreshold = normalizeThreshold(stockItem);
  const listItem = await toStockListItem(ctx, stockItem, branchStockRows);
  const branchStocks = branchStockRows
    .filter((row) => row.stockItemId === stockItem._id)
    .map((row) => toBranchStockRow(row, branchById, lowStockThreshold))
    .sort((left, right) => left.branchName.localeCompare(right.branchName));

  return {
    ...listItem,
    unit: stockItem.unit ?? null,
    isActive: stockItem.isActive,
    branchStocks,
  };
}

function matchesStockSearch(
  item: StockListItemDto,
  search: string | undefined,
): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  return searchTextIncludes(
    [item.name, item.description ?? ""].join(" "),
    needle,
  );
}

function buildStockItemSearchText(item: {
  name: string;
  unit?: string;
  description?: string;
}) {
  return buildSearchText(item.name, item.unit, item.description);
}

async function listStockItemCandidates(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  search: string | undefined,
) {
  const searchTerm = normalizeSearchTerm(search);
  if (!searchTerm) {
    return await ctx.db
      .query("stockItems")
      .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
      .collect();
  }

  return await ctx.db
    .query("stockItems")
    .withSearchIndex("search_text", (q) =>
      q
        .search("searchText", searchTerm)
        .eq("clinicId", clinicId)
        .eq("deletedAt", undefined),
    )
    .collect();
}

function compareStockItems(
  left: StockListItemDto,
  right: StockListItemDto,
  sortBy: StockSortBy | undefined,
  sortOrder: SortOrder,
): number {
  if (!sortBy) {
    return sortOrder === "asc"
      ? left.createdAt.localeCompare(right.createdAt)
      : right.createdAt.localeCompare(left.createdAt);
  }

  switch (sortBy) {
    case "quantity":
      return sortOrder === "asc"
        ? left.quantity - right.quantity
        : right.quantity - left.quantity;
    case "assetValue": {
      const leftValue = Number(left.assetValue) || 0;
      const rightValue = Number(right.assetValue) || 0;
      return sortOrder === "asc"
        ? leftValue - rightValue
        : rightValue - leftValue;
    }
    case "updatedAt":
      return sortOrder === "asc"
        ? left.updatedAt.localeCompare(right.updatedAt)
        : right.updatedAt.localeCompare(left.updatedAt);
    case "name":
    case "createdAt":
    default:
      return sortBy === "createdAt"
        ? sortOrder === "asc"
          ? left.createdAt.localeCompare(right.createdAt)
          : right.createdAt.localeCompare(left.createdAt)
        : compareStrings(left.name, right.name, sortOrder);
  }
}

function matchesStockRule(
  item: StockListItemDto,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "name":
      return matchesStringRule(item.name, rule.operator, rule.value);
    case "assetValue":
      return matchesNumberRule(
        Number(item.assetValue),
        rule.operator,
        rule.value,
      );
    case "createdAt":
      return matchesDateRule(item.createdAt, rule.operator, rule.value);
    default:
      return true;
  }
}

async function listPageForClinic(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  args: {
    page?: number;
    limit?: number;
    search?: string;
    filter?: string;
    /** Omit to aggregate quantities across all branches for the clinic. */
    branchId?: string;
    status?: StockStatus;
    excludeOutOfStock?: string;
    sortBy?: StockSortBy;
    sortOrder?: SortOrder;
  },
): Promise<StockListResponse> {
  const branch = args.branchId
    ? await requireBranchByExternalId(ctx, clinicId, args.branchId)
    : null;
  const page = clampPage(args.page);
  const limit =
    args.limit === undefined && args.page === undefined
      ? Number.MAX_SAFE_INTEGER
      : clampLimit(args.limit, 10);
  const sortOrder = args.sortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);
  const searchTerm = normalizeSearchTerm(args.search);
  const [stockItems, branchStockRows] = await Promise.all([
    listStockItemCandidates(ctx, clinicId, args.search),
    listClinicBranchStock(ctx, clinicId),
  ]);
  const liveItems = stockItems.filter((item) => item.deletedAt === undefined);
  const rows = await Promise.all(
    liveItems.map((item) =>
      toStockListItem(ctx, item, branchStockRows, branch?._id),
    ),
  );
  const filtered = rows.filter(
    (item) =>
      (searchTerm !== null || matchesStockSearch(item, args.search)) &&
      (args.status === undefined || item.status === args.status) &&
      (args.excludeOutOfStock !== "true" || item.quantity > 0) &&
      matchesFilterNode(item, filterNode, matchesStockRule),
  );
  const sorted = [...filtered].sort((left, right) =>
    compareStockItems(left, right, args.sortBy, sortOrder),
  );
  const offset = (page - 1) * limit;
  const pageItems =
    limit === Number.MAX_SAFE_INTEGER
      ? sorted
      : sorted.slice(offset, offset + limit);
  const metaLimit =
    limit === Number.MAX_SAFE_INTEGER ? Math.max(sorted.length, 1) : limit;

  return {
    data: pageItems,
    meta: buildMeta(filtered.length, page, metaLimit),
  };
}

async function createStockItemRecord(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  args: {
    name: string;
    unit?: string | null;
    description?: string | null;
    imageStorageId?: string | null;
    isActive?: boolean;
    lowStockThreshold?: number;
    assetValue?: number;
    branchStocks?: { branchId: string; quantity: number }[];
  },
): Promise<Id<"stockItems">> {
  const timestamp = now();
  const name = args.name.trim();
  const unit = args.unit ?? undefined;
  const description = args.description ?? undefined;
  const stockItemId = await ctx.db.insert("stockItems", {
    clinicId,
    name,
    unit,
    description,
    imageStorageId: args.imageStorageId ?? undefined,
    isActive: args.isActive ?? true,
    searchText: buildStockItemSearchText({ name, unit, description }),
    lowStockThreshold: args.lowStockThreshold,
    assetValue: args.assetValue,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (args.branchStocks?.length) {
    for (const branchStock of args.branchStocks) {
      if (branchStock.quantity <= 0) {
        continue;
      }
      const branch = await requireBranchByExternalId(
        ctx,
        clinicId,
        branchStock.branchId,
      );
      await adjustBranchStock(
        ctx,
        clinicId,
        branch._id,
        stockItemId,
        branchStock.quantity,
      );
    }
  }

  return stockItemId;
}

async function updateStockItemRecord(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  stockItemId: Id<"stockItems">,
  args: {
    name?: string;
    unit?: string | null;
    description?: string | null;
    imageStorageId?: string | null;
    isActive?: boolean;
    lowStockThreshold?: number;
    assetValue?: number;
  },
): Promise<Id<"stockItems">> {
  const stockItem = await requireStockItem(ctx, clinicId, stockItemId);
  const nextImageStorageId =
    args.imageStorageId === undefined
      ? stockItem.imageStorageId
      : (args.imageStorageId ?? undefined);

  if (
    stockItem.imageStorageId &&
    stockItem.imageStorageId !== nextImageStorageId
  ) {
    await scheduleDeleteStockImage(ctx, stockItem.imageStorageId);
  }

  const nextName = args.name === undefined ? stockItem.name : args.name.trim();
  const nextUnit =
    args.unit === undefined ? stockItem.unit : (args.unit ?? undefined);
  const nextDescription =
    args.description === undefined
      ? stockItem.description
      : (args.description ?? undefined);

  await ctx.db.patch(stockItem._id, {
    name: nextName,
    unit: nextUnit,
    description: nextDescription,
    imageStorageId: nextImageStorageId,
    isActive: args.isActive ?? stockItem.isActive,
    searchText: buildStockItemSearchText({
      name: nextName,
      unit: nextUnit,
      description: nextDescription,
    }),
    lowStockThreshold: args.lowStockThreshold ?? stockItem.lowStockThreshold,
    assetValue: args.assetValue ?? stockItem.assetValue,
    updatedAt: now(),
  });

  return stockItem._id;
}

async function removeStockItemRecord(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  stockItemId: Id<"stockItems">,
): Promise<Id<"stockItems">> {
  const stockItem = await requireStockItem(ctx, clinicId, stockItemId);
  await ctx.db.patch(stockItem._id, {
    deletedAt: now(),
    isActive: false,
    updatedAt: now(),
  });
  await scheduleDeleteStockImage(ctx, stockItem.imageStorageId);

  return stockItem._id;
}

function normalizeStockItemId(
  ctx: Pick<QueryCtx | MutationCtx, "db">,
  stockItemId: string,
): Id<"stockItems"> | null {
  return ctx.db.normalizeId("stockItems", stockItemId);
}

async function requireStockItemByExternalId(
  ctx: Pick<QueryCtx | MutationCtx, "db">,
  clinicId: Id<"clinics">,
  stockItemId: string,
): Promise<Doc<"stockItems">> {
  const normalizedStockItemId = normalizeStockItemId(ctx, stockItemId);
  if (!normalizedStockItemId) {
    return await requireStockItem(
      ctx,
      clinicId,
      stockItemId as Id<"stockItems">,
    );
  }

  return await requireStockItem(ctx, clinicId, normalizedStockItemId);
}

async function performBulkRestock(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  args: {
    branchId?: string;
    allBranches?: boolean;
    items: { stockItemId: string; quantity: number }[];
    notes?: string;
    recordExpense?: boolean;
  },
): Promise<BulkRestockResponse> {
  const isAllBranches = args.allBranches === true;
  const targetBranches = isAllBranches
    ? await listActiveClinicBranches(ctx, clinicId)
    : args.branchId
      ? [await requireBranchByExternalId(ctx, clinicId, args.branchId)]
      : [];
  if (targetBranches.length === 0) {
    throw new AppError(ERROR_CODES.BRANCH_NOT_FOUND);
  }

  const items = args.items.filter((item) => item.quantity > 0);
  const createdAt = now();
  const branchById = buildBranchMap(targetBranches);
  const branchStocks: BranchStockRowDto[] = [];

  const resolvedItems = await Promise.all(
    items.map(async (item) => {
      const stockItem = await requireStockItemByExternalId(
        ctx,
        clinicId,
        item.stockItemId,
      );

      return {
        quantity: item.quantity,
        stockItem,
      };
    }),
  );

  const restockBranch = async (
    item: (typeof resolvedItems)[number],
    branch: Doc<"branches">,
  ) => {
    const branchStockId = await adjustBranchStock(
      ctx,
      clinicId,
      branch._id,
      item.stockItem._id,
      item.quantity,
    );
    const branchStock = await ctx.db.get(branchStockId);
    if (!branchStock) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    branchStocks.push(
      toBranchStockRow(
        branchStock,
        branchById,
        normalizeThreshold(item.stockItem),
      ),
    );
  };

  let expenseId: Id<"expenses"> | undefined;
  if (args.recordExpense && resolvedItems.length > 0) {
    const branchCount = targetBranches.length;
    const totalAmount = resolvedItems.reduce(
      (sum, item) =>
        sum + (item.stockItem.assetValue ?? 0) * item.quantity * branchCount,
      0,
    );
    expenseId = await ctx.db.insert("expenses", {
      clinicId,
      ...(isAllBranches
        ? {
            allBranches: true,
            branchSnapshot: buildExpenseBranchSnapshot(targetBranches),
          }
        : { branchId: targetBranches[0]!._id }),
      category: "stock_purchase",
      title: isAllBranches
        ? `${DEFAULT_BULK_RESTOCK_TITLE} ${ALL_BRANCHES_EXPENSE_SUFFIX}`
        : DEFAULT_BULK_RESTOCK_TITLE,
      notes: isAllBranches
        ? appendAllBranchesExpenseNote(args.notes, targetBranches)
        : args.notes,
      totalAmount,
      createdAt,
      updatedAt: createdAt,
    });

    for (const item of resolvedItems) {
      const unitCost = item.stockItem.assetValue ?? 0;
      await ctx.db.insert("expenseItems", {
        clinicId,
        expenseId,
        stockItemId: item.stockItem._id,
        description: item.stockItem.name,
        quantity: item.quantity * branchCount,
        unitCost,
        totalCost: unitCost * item.quantity * branchCount,
        createdAt,
        updatedAt: createdAt,
      });
      for (const branch of targetBranches) {
        await restockBranch(item, branch);
      }
    }
  } else {
    for (const item of resolvedItems) {
      for (const branch of targetBranches) {
        await restockBranch(item, branch);
      }
    }
  }

  return {
    success: true,
    updatedCount: resolvedItems.length * targetBranches.length,
    ...(isAllBranches
      ? {
          allBranches: true,
          branchIds: targetBranches.map((branch) => getBranchPublicId(branch)),
        }
      : { branchId: getBranchPublicId(targetBranches[0]!) }),
    ...(expenseId ? { expenseId } : {}),
    branchStocks,
  };
}

export const list = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    const stockItems = await ctx.db
      .query("stockItems")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect();

    const liveItems = stockItems.filter((item) => item.deletedAt === undefined);

    return await Promise.all(
      liveItems.map(async (item) => ({
        ...item,
        imageUrl: getImageUrl(item.imageStorageId),
      })),
    );
  },
});

export const listPage = clinicQuery({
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
  handler: async (ctx, args): Promise<StockListResponse> => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    return await listPageForClinic(ctx, ctx.clinicId, args);
  },
});

export const get = clinicQuery({
  args: {
    stockItemId: v.id("stockItems"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    return await buildStockDetail(ctx, ctx.clinicId, args.stockItemId);
  },
});

export const getBranchStock = clinicQuery({
  args: {
    branchId: v.string(),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    const branch = await requireBranchByExternalId(
      ctx,
      ctx.clinicId,
      args.branchId,
    );
    const rows = await ctx.db
      .query("branchStock")
      .withIndex("by_branch", (q) => q.eq("branchId", branch._id))
      .collect();

    return rows.map((row) => ({
      ...row,
      branchId: getBranchPublicId(branch),
    }));
  },
});

export const generateUploadUrl = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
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
        clinicIdArg: args.clinicId,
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

export const create = clinicMutation({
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
    const stockItemId = await createStockItemRecord(ctx, ctx.clinicId, args);

    return { stockItemId };
  },
});

export const update = clinicMutation({
  args: {
    stockItemId: v.id("stockItems"),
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
    const stockItemId = await updateStockItemRecord(
      ctx,
      ctx.clinicId,
      args.stockItemId,
      args,
    );

    return { stockItemId };
  },
});

export const remove = clinicMutation({
  args: {
    stockItemId: v.id("stockItems"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_DELETE);
    const stockItemId = await removeStockItemRecord(
      ctx,
      ctx.clinicId,
      args.stockItemId,
    );

    return { stockItemId };
  },
});

export const restock = clinicMutation({
  args: {
    branchId: v.string(),
    stockItemId: v.id("stockItems"),
    quantity: v.number(),
  },
  handler: async (ctx, args) => {
    requireBranchStockEditPermission(ctx);
    const branch = await requireBranchByExternalId(
      ctx,
      ctx.clinicId,
      args.branchId,
    );
    const branchStockId = await adjustBranchStock(
      ctx,
      ctx.clinicId,
      branch._id,
      args.stockItemId,
      args.quantity,
    );

    return { branchStockId };
  },
});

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
  handler: async (ctx, args): Promise<StockListResponse> => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    return await listPageForClinic(ctx, ctx.clinicId, args);
  },
});

export const getForActiveClinic = activeClinicQuery({
  args: {
    stockItemId: v.string(),
  },
  handler: async (ctx, args): Promise<StockDetailDto> => {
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
  handler: async (ctx, args): Promise<BranchStockListResponse> => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_READ);
    const stockItem = await requireStockItemByExternalId(
      ctx,
      ctx.clinicId,
      args.stockItemId,
    );
    const [branches, branchStockRows] = await Promise.all([
      listActiveClinicBranches(ctx, ctx.clinicId),
      listClinicBranchStock(ctx, ctx.clinicId),
    ]);
    const branchById = buildBranchMap(branches);
    const lowStockThreshold = normalizeThreshold(stockItem);

    return {
      data: branchStockRows
        .filter((row) => row.stockItemId === stockItem._id)
        .map((row) => toBranchStockRow(row, branchById, lowStockThreshold))
        .sort((left, right) => left.branchName.localeCompare(right.branchName)),
    };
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
  handler: async (ctx, args): Promise<StockDetailDto> => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_CREATE);
    const stockItemId = await createStockItemRecord(ctx, ctx.clinicId, args);

    return await buildStockDetail(ctx, ctx.clinicId, stockItemId);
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
  handler: async (ctx, args): Promise<StockDetailDto> => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_UPDATE);
    const stockItem = await requireStockItemByExternalId(
      ctx,
      ctx.clinicId,
      args.stockItemId,
    );
    const stockItemId = await updateStockItemRecord(
      ctx,
      ctx.clinicId,
      stockItem._id,
      args,
    );

    return await buildStockDetail(ctx, ctx.clinicId, stockItemId);
  },
});

export const removeForActiveClinic = activeClinicMutation({
  args: {
    stockItemId: v.string(),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.STOCK_DELETE);
    const stockItem = await requireStockItemByExternalId(
      ctx,
      ctx.clinicId,
      args.stockItemId,
    );
    const stockItemId = await removeStockItemRecord(
      ctx,
      ctx.clinicId,
      stockItem._id,
    );

    return { stockItemId };
  },
});

export const addBranchStockForActiveClinic = activeClinicMutation({
  args: {
    stockItemId: v.string(),
    branchId: v.string(),
    quantity: v.number(),
  },
  handler: async (ctx, args): Promise<BranchStockRowDto> => {
    requireBranchStockEditPermission(ctx);
    const [stockItem, branch] = await Promise.all([
      requireStockItemByExternalId(ctx, ctx.clinicId, args.stockItemId),
      requireBranchByExternalId(ctx, ctx.clinicId, args.branchId),
    ]);
    const branchStockId = await adjustBranchStock(
      ctx,
      ctx.clinicId,
      branch._id,
      stockItem._id,
      args.quantity,
    );
    const branchStock = await ctx.db.get(branchStockId);
    if (!branchStock) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    return toBranchStockRow(
      branchStock,
      new Map([[branch._id, branch]]),
      normalizeThreshold(stockItem),
    );
  },
});

export const updateBranchStockForActiveClinic = activeClinicMutation({
  args: {
    stockItemId: v.string(),
    branchId: v.string(),
    quantity: v.number(),
  },
  handler: async (ctx, args): Promise<BranchStockRowDto> => {
    requireBranchStockEditPermission(ctx);
    const [stockItem, branch] = await Promise.all([
      requireStockItemByExternalId(ctx, ctx.clinicId, args.stockItemId),
      requireBranchByExternalId(ctx, ctx.clinicId, args.branchId),
    ]);
    const existingBranchStock = await ctx.db
      .query("branchStock")
      .withIndex("by_branch_and_stock_item", (q) =>
        q.eq("branchId", branch._id).eq("stockItemId", stockItem._id),
      )
      .unique();
    const currentQuantity = existingBranchStock?.physicalQuantity ?? 0;
    const quantityDelta = args.quantity - currentQuantity;
    const branchStockId = await adjustBranchStock(
      ctx,
      ctx.clinicId,
      branch._id,
      stockItem._id,
      quantityDelta,
    );
    const branchStock = await ctx.db.get(branchStockId);
    if (!branchStock) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    return toBranchStockRow(
      branchStock,
      new Map([[branch._id, branch]]),
      normalizeThreshold(stockItem),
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
  handler: async (ctx, args): Promise<BulkRestockResponse> => {
    requireBranchStockEditPermission(ctx);
    return await performBulkRestock(ctx, ctx.clinicId, args);
  },
});
