import type { QueryClient } from '@/lib/convex/live-state';
import { invalidateSalesRelatedStats } from '../dashboard/cache-utils';
import { keys } from './keys';
import type { Expense, ExpenseListResponse } from '../common/api-types';

export function setExpenseCreatedFromResponse(
  queryClient: QueryClient,
  data: Expense
): void {
  queryClient.setQueryData<Expense>(keys.detail(data.id), data);
  queryClient.setQueriesData<ExpenseListResponse>(
    { queryKey: keys.lists() },
    (old) => {
      if (!old) {
        return old;
      }

      const idx = old.data.findIndex((e) => e.id === data.id);
      if (idx === -1) {
        return {
          ...old,
          data: [data, ...old.data],
          meta: { ...old.meta, total: old.meta.total + 1 }
        };
      }

      const next = [...old.data];
      next[idx] = data;

      return { ...old, data: next };
    }
  );
}

export function onSettledExpenses(
  queryClient: QueryClient,
  expenseId?: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.lists() });
  if (expenseId) {
    queryClient.invalidateQueries({ queryKey: keys.detail(expenseId) });
  }
  invalidateSalesRelatedStats(queryClient);
}
