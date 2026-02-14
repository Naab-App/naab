import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  CreateExpenseRequest,
  Expense,
  ExpenseListResponse,
  ExpenseQueryParams
} from './types';

async function getExpensesFn(
  params?: ExpenseQueryParams
): Promise<ExpenseListResponse> {
  const response = await apiClient.GET('/api/v1/expenses', {
    params: { query: params }
  });

  return ensureData(response.data, '/api/v1/expenses') as ExpenseListResponse;
}

async function getExpenseFn(expenseId: string): Promise<Expense> {
  const response = await apiClient.GET('/api/v1/expenses/{expenseId}', {
    params: { path: { expenseId } }
  });

  return ensureData(response.data, `/api/v1/expenses/${expenseId}`) as Expense;
}

async function createExpenseFn(body: CreateExpenseRequest): Promise<Expense> {
  const response = await apiClient.POST('/api/v1/expenses', { body });

  return ensureData(response.data, '/api/v1/expenses') as Expense;
}

async function deleteExpenseFn(expenseId: string): Promise<void> {
  await apiClient.DELETE('/api/v1/expenses/{expenseId}', {
    params: { path: { expenseId } }
  });
}

export const functions = {
  getExpenses: getExpensesFn,
  getExpense: getExpenseFn,
  createExpense: createExpenseFn,
  deleteExpense: deleteExpenseFn
};

export { getExpensesFn, getExpenseFn, createExpenseFn, deleteExpenseFn };
