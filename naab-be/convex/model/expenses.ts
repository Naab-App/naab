import { v } from "convex/values";
import type { ClinicQueryCtx } from "../functions";
import { expenseCategoryValidator } from "../lib/clinical";
import type { BackendFilterRule } from "../lib/listing";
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
} from "../lib/listing";
import { sortOrderValidator } from "../lib/validators";
import { buildExpenseReadModel } from "./readModels";
import { normalizeSearchTerm, searchTextIncludes } from "./searchText";

type ExpenseReadModel = Awaited<ReturnType<typeof buildExpenseReadModel>>;
type ExpenseSortBy = "category" | "totalAmount" | "createdAt";

interface ExpenseDetailedPageArgs {
  page?: number;
  limit?: number;
  category?: "stock_purchase" | "other";
  search?: string;
  filter?: string;
  sortBy?: ExpenseSortBy;
  sortOrder?: SortOrder;
}

const expenseSortByValidator = v.union(
  v.literal("category"),
  v.literal("totalAmount"),
  v.literal("createdAt"),
);

export const expenseDetailedPageArgs = {
  page: v.optional(v.number()),
  limit: v.optional(v.number()),
  category: v.optional(expenseCategoryValidator),
  search: v.optional(v.string()),
  filter: v.optional(v.string()),
  sortBy: v.optional(expenseSortByValidator),
  sortOrder: v.optional(sortOrderValidator),
};

function matchesExpenseSearch(expense: ExpenseReadModel, search?: string) {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  return searchTextIncludes(
    [
      expense.notes ?? "",
      expense.category,
      expense.totalAmount,
      expense.branchName ?? "",
      ...expense.items.map((item) => item.stockItemName ?? ""),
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
  sortBy: ExpenseSortBy | undefined,
  sortOrder: SortOrder,
): number {
  switch (sortBy ?? "createdAt") {
    case "category":
      return compareStrings(left.category, right.category, sortOrder);
    case "totalAmount": {
      const diff = Number(left.totalAmount) - Number(right.totalAmount);
      return sortOrder === "asc" ? diff : -diff;
    }
    case "createdAt":
      return sortOrder === "asc"
        ? left.createdAt.localeCompare(right.createdAt)
        : right.createdAt.localeCompare(left.createdAt);
  }
}

export async function buildExpenseDetailedPage(
  ctx: ClinicQueryCtx,
  args: ExpenseDetailedPageArgs,
): Promise<{ data: ExpenseReadModel[]; meta: ListMeta }> {
  const page = clampPage(args.page);
  const sortOrder = args.sortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);
  const rows = (
    await ctx.db
      .query("expenses")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect()
  ).filter((expense) => expense.deletedAt === undefined);
  const detailed = await Promise.all(
    rows.map((expense) => buildExpenseReadModel(ctx, expense)),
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
