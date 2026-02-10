import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { invalidateExpenses, onSettledExpenses } from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateExpenseRequest,
  Expense,
  ExpenseQueryOptions,
  ExpenseQueryParams
} from './types';

interface MutationCallbacks<TData, TVariables> {
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: Error, variables: TVariables) => void;
}

export const hooks = {
  useGetExpenses: (
    params?: ExpenseQueryParams,
    options?: ExpenseQueryOptions<
      Awaited<ReturnType<typeof functions.getExpenses>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getExpenses(params),
      ...options
    });
  },

  useGetExpense: (
    expenseId: string,
    options?: ExpenseQueryOptions<
      Awaited<ReturnType<typeof functions.getExpense>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(expenseId),
      queryFn: () => functions.getExpense(expenseId),
      enabled: !!expenseId,
      ...options
    });
  },

  useCreateExpense: (
    options?: MutationCallbacks<Expense, CreateExpenseRequest>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createExpense,
      onSuccess: (data, variables) => {
        invalidateExpenses(queryClient);
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      }
    });
  },

  useDeleteExpense: (options?: MutationCallbacks<void, string>) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.delete,
      mutationFn: functions.deleteExpense,
      onSuccess: (data, expenseId) => {
        onSettledExpenses(queryClient, expenseId);
        options?.onSuccess?.(data, expenseId);
      },
      onError: (error, expenseId) => {
        options?.onError?.(error, expenseId);
      }
    });
  }
};

export const expenses = hooks;
