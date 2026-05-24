import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { AppError, ERROR_CODES } from "../../lib/errors";
import type { BackendFilterRule } from "../../lib/listing";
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
} from "../../lib/listing";
import { publicUrlForS3ObjectKey } from "../../lib/s3";
import { literalUnion } from "../../lib/validators";
import {
  STOCK_STATUSES,
  resolveStockStatus,
  type StockStatus,
} from "@naab/shared/stock";
import {
  getBranchPublicId,
  listActiveClinicBranches,
  requireBranchByExternalId,
} from "../branches";
import { now } from "../../lib/time";
import { requireStockItem } from "../clinical/records";
import { adjustBranchStock, getBranchStock } from "./stock";
import { buildSearchText, normalizeSearchTerm } from "../searchText";
import { toIsoTimestamp } from "../readModels";

type ReadCtx = Pick<QueryCtx | MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db" | "scheduler">;

export type StockSortBy =
  | "name"
  | "quantity"
  | "assetValue"
  | "createdAt"
  | "updatedAt";

export interface BranchStockRowDto {
  id: Id<"branchStock">;
  stockItemId: Id<"stockItems">;
  branchId: string;
  branchName: string;
  quantity: number;
  status: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StockListItemDto {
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

export interface StockDetailDto extends StockListItemDto {
  unit: string | null;
  isActive: boolean;
  branchStocks: BranchStockRowDto[];
}

export interface StockListResponse {
  data: StockListItemDto[];
  meta: ListMeta;
}

export interface BranchStockListResponse {
  data: BranchStockRowDto[];
}

export interface BulkRestockResponse {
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

export const stockSortByValidator = v.union(
  v.literal("name"),
  v.literal("quantity"),
  v.literal("assetValue"),
  v.literal("createdAt"),
  v.literal("updatedAt"),
);

export const stockStatusValidator = literalUnion(STOCK_STATUSES);

export const branchStocksValidator = v.optional(
  v.array(
    v.object({
      branchId: v.string(),
      quantity: v.number(),
    }),
  ),
);

export const stockPresignResultValidator = v.object({
  uploadUrl: v.string(),
  storageId: v.string(),
  uploadHeaders: v.record(v.string(), v.string()),
});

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
  return resolveStockStatus(quantity, lowStockThreshold);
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
  ctx: ReadCtx,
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
    createdAt: toIsoTimestamp(row.createdAt)!,
    updatedAt: toIsoTimestamp(row.updatedAt)!,
  };
}

function branchStocksForItem(
  stockItem: Doc<"stockItems">,
  branchStockRows: Doc<"branchStock">[],
  branchById: Map<Id<"branches">, Doc<"branches">>,
): BranchStockRowDto[] {
  const lowStockThreshold = normalizeThreshold(stockItem);

  return branchStockRows
    .filter((row) => row.stockItemId === stockItem._id)
    .map((row) => toBranchStockRow(row, branchById, lowStockThreshold))
    .sort((left, right) => left.branchName.localeCompare(right.branchName));
}

function toStockListItem(
  item: Doc<"stockItems">,
  branchStockRows: Doc<"branchStock">[],
  branchId?: Id<"branches">,
): StockListItemDto {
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
    createdAt: toIsoTimestamp(item.createdAt)!,
    updatedAt: toIsoTimestamp(item.updatedAt)!,
  };
}

export async function buildStockDetail(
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
  const listItem = toStockListItem(stockItem, branchStockRows);

  return {
    ...listItem,
    unit: stockItem.unit ?? null,
    isActive: stockItem.isActive,
    branchStocks: branchStocksForItem(stockItem, branchStockRows, branchById),
  };
}

export async function listBranchStocksForStockItem(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  stockItem: Doc<"stockItems">,
): Promise<BranchStockListResponse> {
  const [branches, branchStockRows] = await Promise.all([
    listActiveClinicBranches(ctx, clinicId),
    listClinicBranchStock(ctx, clinicId),
  ]);

  return {
    data: branchStocksForItem(
      stockItem,
      branchStockRows,
      buildBranchMap(branches),
    ),
  };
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

export async function listPageForClinic(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  args: {
    page?: number;
    limit?: number;
    search?: string;
    filter?: string;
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
  const [stockItems, branchStockRows] = await Promise.all([
    listStockItemCandidates(ctx, clinicId, args.search),
    listClinicBranchStock(ctx, clinicId),
  ]);
  const liveItems = stockItems.filter((item) => item.deletedAt === undefined);
  const rows = liveItems.map((item) =>
    toStockListItem(item, branchStockRows, branch?._id),
  );
  const filtered = rows.filter(
    (item) =>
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

export async function scheduleDeleteStockImage(
  ctx: Pick<MutationCtx, "scheduler">,
  storageId: string | undefined,
) {
  if (!storageId) {
    return;
  }

  await ctx.scheduler.runAfter(
    0,
    internal.internal.uploadsActions.deleteStoredObject,
    { key: storageId },
  );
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

export async function createStockItem(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  args: Parameters<typeof createStockItemRecord>[2],
): Promise<StockDetailDto> {
  const stockItemId = await createStockItemRecord(ctx, clinicId, args);

  return await buildStockDetail(ctx, clinicId, stockItemId);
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

export async function updateStockItem(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  stockItemId: Id<"stockItems">,
  args: Parameters<typeof updateStockItemRecord>[3],
): Promise<StockDetailDto> {
  const updatedId = await updateStockItemRecord(
    ctx,
    clinicId,
    stockItemId,
    args,
  );

  return await buildStockDetail(ctx, clinicId, updatedId);
}

export async function requireStockItemByExternalId(
  ctx: ReadCtx,
  clinicId: Id<"clinics">,
  stockItemId: string,
): Promise<Doc<"stockItems">> {
  const normalizedStockItemId = ctx.db.normalizeId("stockItems", stockItemId);
  if (!normalizedStockItemId) {
    throw new AppError(ERROR_CODES.STOCK_ITEM_NOT_FOUND);
  }

  return await requireStockItem(ctx, clinicId, normalizedStockItemId);
}

export async function adjustBranchStockForItem(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  stockItem: Doc<"stockItems">,
  branch: Doc<"branches">,
  quantityDelta: number,
): Promise<BranchStockRowDto> {
  const branchStockId = await adjustBranchStock(
    ctx,
    clinicId,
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
}

export async function performBulkRestock(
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
    }
  }

  for (const item of resolvedItems) {
    for (const branch of targetBranches) {
      await restockBranch(item, branch);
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

export async function setBranchStockQuantity(
  ctx: WriteCtx,
  clinicId: Id<"clinics">,
  stockItem: Doc<"stockItems">,
  branch: Doc<"branches">,
  quantity: number,
): Promise<BranchStockRowDto> {
  const existingBranchStock = await getBranchStock(
    ctx,
    branch._id,
    stockItem._id,
  );
  const currentQuantity = existingBranchStock?.physicalQuantity ?? 0;

  return adjustBranchStockForItem(
    ctx,
    clinicId,
    stockItem,
    branch,
    quantity - currentQuantity,
  );
}
