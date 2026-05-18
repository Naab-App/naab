import { v } from "convex/values";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
  type ClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { expenseCategoryValidator } from "./lib/clinical";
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
import { sortOrderValidator as listSortOrderValidator } from "./lib/validators";
import { requireBranchByExternalId } from "./model/branches";
import { now } from "./model/clinical/common";
import { requireExpense } from "./model/clinical/records";
import { adjustBranchStock } from "./model/inventory/stock";
import { buildExpenseReadModel } from "./model/readModels";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";

type ExpenseReadModel = Awaited<ReturnType<typeof buildExpenseReadModel>>;

export interface ExpenseListResponse {
  data: ExpenseReadModel[];
  meta: ListMeta;
}

const listSortByValidator = v.union(
  v.literal("category"),
  v.literal("totalAmount"),
  v.literal("createdAt"),
);

export interface ExpenseDetailedPageArgs {
  page?: number;
  limit?: number;
  category?: "stock_purchase" | "other";
  search?: string;
  filter?: string;
  sortBy?: "category" | "totalAmount" | "createdAt";
  sortOrder?: SortOrder;
}

async function collectVisibleExpenses(ctx: ClinicQueryCtx) {
  const expenses = await ctx.db
    .query("expenses")
    .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();

  return expenses.filter((expense) => expense.deletedAt === undefined);
}

async function listVisibleExpenses(ctx: ClinicQueryCtx) {
  requireClinicPermission(ctx, PERMISSIONS.EXPENSES_READ);

  return await collectVisibleExpenses(ctx);
}

function matchesExpenseSearch(
  expense: ExpenseReadModel,
  search: string | undefined,
): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  const itemNames = (expense.items ?? []).map(
    (item) => item.stockItemName ?? "",
  );

  return searchTextIncludes(
    [
      expense.notes ?? "",
      expense.category,
      expense.totalAmount,
      expense.branchName ?? "",
      ...itemNames,
    ].join(" "),
    needle,
  );
}

function matchesExpenseRule(
  expense: ExpenseReadModel,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "category":
      return matchesStringRule(expense.category, rule.operator, rule.value);
    case "totalAmount":
      return matchesNumberRule(
        Number(expense.totalAmount),
        rule.operator,
        rule.value,
      );
    case "notes":
      return matchesStringRule(
        expense.notes ?? null,
        rule.operator,
        rule.value,
      );
    case "createdAt":
      return matchesDateRule(expense.createdAt, rule.operator, rule.value);
    default:
      return true;
  }
}

function compareExpenses(
  left: ExpenseReadModel,
  right: ExpenseReadModel,
  sortBy: "category" | "totalAmount" | "createdAt" | undefined,
  sortOrder: SortOrder,
): number {
  if (!sortBy) {
    return sortOrder === "asc"
      ? left.createdAt.localeCompare(right.createdAt)
      : right.createdAt.localeCompare(left.createdAt);
  }

  switch (sortBy) {
    case "category":
      return compareStrings(left.category, right.category, sortOrder);
    case "totalAmount": {
      const diff = Number(left.totalAmount) - Number(right.totalAmount);
      return sortOrder === "asc" ? diff : -diff;
    }
    case "createdAt":
    default:
      return sortOrder === "asc"
        ? left.createdAt.localeCompare(right.createdAt)
        : right.createdAt.localeCompare(left.createdAt);
  }
}

export const list = clinicQuery({
  args: {},
  handler: (ctx) => listVisibleExpenses(ctx),
});

export const listDetailed = clinicQuery({
  args: {},
  handler: async (ctx) => {
    const expenses = await listVisibleExpenses(ctx);

    return await Promise.all(
      expenses.map((expense) => buildExpenseReadModel(ctx, expense)),
    );
  },
});

export async function buildExpenseDetailedPage(
  ctx: ClinicQueryCtx,
  args: ExpenseDetailedPageArgs,
): Promise<ExpenseListResponse> {
  const page = clampPage(args.page);
  const limit =
    args.limit === undefined && args.page === undefined
      ? Number.MAX_SAFE_INTEGER
      : clampLimit(args.limit, 10);
  const sortOrder = args.sortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);
  const expenses = await collectVisibleExpenses(ctx);
  const detailed = await Promise.all(
    expenses.map((expense) => buildExpenseReadModel(ctx, expense)),
  );
  const filtered = detailed.filter(
    (expense) =>
      (args.category === undefined || expense.category === args.category) &&
      matchesExpenseSearch(expense, args.search) &&
      matchesFilterNode(expense, filterNode, matchesExpenseRule),
  );
  const sorted = [...filtered].sort((left, right) =>
    compareExpenses(left, right, args.sortBy, sortOrder),
  );
  const offset = (page - 1) * limit;
  const data =
    limit === Number.MAX_SAFE_INTEGER
      ? sorted
      : sorted.slice(offset, offset + limit);
  const metaLimit =
    limit === Number.MAX_SAFE_INTEGER ? Math.max(sorted.length, 1) : limit;

  return {
    data,
    meta: buildMeta(filtered.length, page, metaLimit),
  };
}

export const listDetailedPage = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    category: v.optional(expenseCategoryValidator),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(listSortByValidator),
    sortOrder: v.optional(listSortOrderValidator),
  },
  handler: async (ctx, args): Promise<ExpenseListResponse> => {
    requireClinicPermission(ctx, PERMISSIONS.EXPENSES_READ);

    return await buildExpenseDetailedPage(ctx, args);
  },
});

export const get = clinicQuery({
  args: {
    expenseId: v.id("expenses"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPENSES_READ);
    const expense = await requireExpense(ctx, ctx.clinicId, args.expenseId);

    return await buildExpenseReadModel(ctx, expense);
  },
});

export const create = clinicMutation({
  args: {
    branchId: v.optional(v.string()),
    category: expenseCategoryValidator,
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
    totalAmount: v.optional(v.number()),
    items: v.array(
      v.object({
        stockItemId: v.optional(v.id("stockItems")),
        description: v.optional(v.string()),
        quantity: v.optional(v.number()),
        unitCost: v.optional(v.number()),
        totalCost: v.optional(v.number()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPENSES_CREATE);
    const branch = args.branchId
      ? await requireBranchByExternalId(ctx, ctx.clinicId, args.branchId)
      : null;
    const createdAt = now();
    const normalizedItems = args.items.map((item) => {
      const quantity = item.quantity ?? 0;
      const unitCost = item.unitCost ?? 0;
      const totalCost =
        item.totalCost ??
        (quantity > 0 && unitCost > 0 ? quantity * unitCost : unitCost);

      return {
        stockItemId: item.stockItemId,
        description: item.description,
        quantity: item.quantity,
        unitCost: item.unitCost,
        totalCost,
      };
    });
    const totalFromItems = normalizedItems.reduce(
      (sum, item) => sum + item.totalCost,
      0,
    );
    const totalAmount =
      normalizedItems.length > 0 ? totalFromItems : (args.totalAmount ?? 0);
    const title =
      args.title?.trim() || args.notes?.trim()?.slice(0, 200) || "Expense";

    const expenseId = await ctx.db.insert("expenses", {
      clinicId: ctx.clinicId,
      branchId: branch?._id,
      category: args.category,
      title,
      notes: args.notes,
      totalAmount,
      createdAt,
      updatedAt: createdAt,
    });

    await Promise.all(
      normalizedItems.map(async (item) => {
        await ctx.db.insert("expenseItems", {
          clinicId: ctx.clinicId,
          expenseId,
          stockItemId: item.stockItemId,
          description: item.description,
          quantity: item.quantity,
          unitCost: item.unitCost,
          totalCost: item.totalCost,
          createdAt,
          updatedAt: createdAt,
        });
        if (
          args.category === "stock_purchase" &&
          branch &&
          item.stockItemId &&
          item.quantity
        ) {
          await adjustBranchStock(
            ctx,
            ctx.clinicId,
            branch._id,
            item.stockItemId,
            item.quantity,
          );
        }
      }),
    );

    const created = await ctx.db.get(expenseId);
    if (!created) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    return await buildExpenseReadModel(ctx, created);
  },
});

export const remove = clinicMutation({
  args: {
    expenseId: v.id("expenses"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPENSES_DELETE);
    const expense = await requireExpense(ctx, ctx.clinicId, args.expenseId);
    const items = await ctx.db
      .query("expenseItems")
      .withIndex("by_expense", (q) => q.eq("expenseId", expense._id))
      .collect();
    const stockPurchaseBranchIds =
      expense.allBranches && expense.branchSnapshot?.length
        ? expense.branchSnapshot.map((branch) => branch.branchId)
        : expense.branchId
          ? [expense.branchId]
          : [];

    if (
      expense.category === "stock_purchase" &&
      stockPurchaseBranchIds.length > 0
    ) {
      for (const item of items) {
        if (item.stockItemId && item.quantity) {
          const quantityPerBranch = expense.allBranches
            ? item.quantity / stockPurchaseBranchIds.length
            : item.quantity;

          for (const branchId of stockPurchaseBranchIds) {
            await adjustBranchStock(
              ctx,
              ctx.clinicId,
              branchId,
              item.stockItemId,
              -quantityPerBranch,
            );
          }
        }
      }
    }

    await ctx.db.patch(expense._id, {
      deletedAt: now(),
      updatedAt: now(),
    });
    return { expenseId: expense._id };
  },
});
