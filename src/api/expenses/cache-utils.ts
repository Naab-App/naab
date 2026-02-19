import type { QueryClient } from '@tanstack/react-query';
import { invalidateSalesRelatedStats } from '../dashboard/cache-utils';
import { expenseKeys } from './keys';

export function invalidateExpenses(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
}

export function invalidateExpenseDetail(
  queryClient: QueryClient,
  expenseId: string
) {
  queryClient.invalidateQueries({ queryKey: expenseKeys.detail(expenseId) });
}

export function onSettledExpenses(
  queryClient: QueryClient,
  expenseId?: string
) {
  invalidateExpenses(queryClient);
  if (expenseId) {
    invalidateExpenseDetail(queryClient, expenseId);
  }
  invalidateSalesRelatedStats(queryClient);
}
