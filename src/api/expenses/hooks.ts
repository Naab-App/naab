import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { invalidateExpenses, onSettledExpenses } from './cache-utils';
import { expenseKeys } from './keys';
import {
  createExpenseFn,
  deleteExpenseFn,
  getExpenseFn,
  getExpensesFn
} from './requests';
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

export const expenses = {
  useGetExpenses: (
    params?: ExpenseQueryParams,
    options?: ExpenseQueryOptions<Awaited<ReturnType<typeof getExpensesFn>>>
  ) => {
    return useQuery({
      queryKey: expenseKeys.list(params),
      queryFn: () => getExpensesFn(params),
      ...options
    });
  },

  useGetExpense: (
    expenseId: string,
    options?: ExpenseQueryOptions<Awaited<ReturnType<typeof getExpenseFn>>>
  ) => {
    return useQuery({
      queryKey: expenseKeys.detail(expenseId),
      queryFn: () => getExpenseFn(expenseId),
      enabled: !!expenseId,
      ...options
    });
  },

  useCreateExpense: (options?: MutationCallbacks<Expense, CreateExpenseRequest>) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: expenseKeys.create,
      mutationFn: createExpenseFn,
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
      mutationKey: expenseKeys.delete,
      mutationFn: deleteExpenseFn,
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
