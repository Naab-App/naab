import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import type { MutationCallbacks } from '../common/types';
import {
  onErrorExpense,
  onMutateCreateExpense,
  onMutateDeleteExpense,
  onSettledExpenses,
  setCreatedExpenseIdFromResponse
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateExpenseRequest,
  Expense,
  ExpenseQueryOptions,
  ExpenseQueryParams
} from './types';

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
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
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
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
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
      onMutate: (variables) => onMutateCreateExpense(queryClient, variables),
      onSuccess: (data, variables, context) => {
        if (context?.tempId) {
          setCreatedExpenseIdFromResponse(queryClient, context.tempId, data);
        }
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorExpense(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledExpenses(queryClient);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeleteExpense: (options?: MutationCallbacks<void, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: functions.deleteExpense,
      onMutate: (expenseId) => onMutateDeleteExpense(queryClient, expenseId),
      onSuccess: (data, expenseId, context) => {
        options?.onSuccess?.(data, expenseId, context);
      },
      onError: (error, expenseId, context) => {
        onErrorExpense(queryClient, context);
        options?.onError?.(error, expenseId, context);
      },
      onSettled: (data, error, expenseId, context) => {
        onSettledExpenses(queryClient, expenseId);
        options?.onSettled?.(data, error, expenseId, context);
      }
    });
  }
};

export const expenses = hooks;
