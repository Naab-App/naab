import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import { invalidateExpenses, onSettledExpenses } from './cache-utils';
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
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        invalidateExpenses(queryClient);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeleteExpense: (options?: MutationCallbacks<void, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: functions.deleteExpense,
      onSuccess: (data, expenseId, context) => {
        options?.onSuccess?.(data, expenseId, context);
      },
      onError: (error, expenseId, context) => {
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
