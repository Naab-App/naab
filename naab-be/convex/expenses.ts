import { v } from "convex/values";
import { requireClinicPermission, type ClinicQueryCtx } from "./functions";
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

