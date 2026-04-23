import { queryOptions as tanstackQueryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { ExpenseQueryParams } from '../common/api-types';

export const queryOptions = {
  list: (params?: ExpenseQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getExpenses(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  detail: (expenseId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(expenseId),
      queryFn: () => functions.getExpense(expenseId),
      enabled: !!expenseId,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const expensesQueryOptions = queryOptions.list;
export const expenseQueryOptions = queryOptions.detail;
