import { queryOptions } from '@tanstack/react-query';

import { expenseKeys } from './keys';
import { getExpenseFn, getExpensesFn } from './requests';
import type { ExpenseQueryParams } from './types';

export const expensesQueryOptions = (params?: ExpenseQueryParams) =>
  queryOptions({
    queryKey: expenseKeys.list(params),
    queryFn: () => getExpensesFn(params)
  });

export const expenseQueryOptions = (expenseId: string) =>
  queryOptions({
    queryKey: expenseKeys.detail(expenseId),
    queryFn: () => getExpenseFn(expenseId),
    enabled: !!expenseId
  });
