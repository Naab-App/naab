import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { ExpenseQueryParams } from './types';

export const queryOptions = {
  list: (params?: ExpenseQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getExpenses(params)
    }),
  detail: (expenseId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(expenseId),
      queryFn: () => functions.getExpense(expenseId),
      enabled: !!expenseId
    })
};

export const expensesQueryOptions = queryOptions.list;
export const expenseQueryOptions = queryOptions.detail;
