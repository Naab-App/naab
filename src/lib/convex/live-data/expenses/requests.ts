import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  CreateExpenseRequest,
  Expense,
  ExpenseListResponse,
  ExpenseQueryParams
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getExpensesFn(
  params?: ExpenseQueryParams
): Promise<ExpenseListResponse> {
  return await requireConvexClient().query(
    convexApi.expenses.listDetailedPage,
    {
      page: params?.page,
      limit: params?.limit,
      category: params?.category,
      search: params?.search,
      filter: params?.filter,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder
    }
  );
}

async function getExpenseFn(expenseId: string): Promise<Expense> {
  return await requireConvexClient().query(convexApi.expenses.get, {
    expenseId
  });
}

async function createExpenseFn(body: CreateExpenseRequest): Promise<Expense> {
  const items =
    body.items?.map((item) => ({
      stockItemId: item.stockItemId,
      quantity: item.quantity,
      unitCost: item.unitPrice,
      totalCost: item.quantity * item.unitPrice
    })) ?? [];

  return await requireConvexClient().mutation(convexApi.expenses.create, {
    branchId: body.branchId,
    category: body.category ?? 'other',
    notes: body.notes,
    totalAmount: body.totalAmount,
    items
  });
}

async function deleteExpenseFn(expenseId: string): Promise<void> {
  await requireConvexClient().mutation(convexApi.expenses.remove, {
    expenseId
  });
}

export const functions = {
  getExpenses: getExpensesFn,
  getExpense: getExpenseFn,
  createExpense: createExpenseFn,
  deleteExpense: deleteExpenseFn
};

export { getExpensesFn, getExpenseFn, createExpenseFn, deleteExpenseFn };
