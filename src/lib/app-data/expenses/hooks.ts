import { useMutation, useQueryClient } from '@/lib/react-query-compat';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMemo, useRef } from 'react';
import { useQuery as useConvexQuery } from 'convex/react';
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
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getExpenses>> | undefined
    >(undefined);
    const enabled = options?.enabled ?? true;
    const queryArgs = useMemo(() => {
      if (!enabled || convexAuthedQuerySkip) {
        return 'skip' as const;
      }

      return {
        page: params?.page,
        limit: params?.limit,
        category: params?.category,
        search: params?.search,
        filter: params?.filter,
        sortBy: params?.sortBy,
        sortOrder: params?.sortOrder
      };
    }, [
      convexAuthedQuerySkip,
      enabled,
      params?.category,
      params?.filter,
      params?.limit,
      params?.page,
      params?.search,
      params?.sortBy,
      params?.sortOrder
    ]);
    const query = useConvexQuery(
      convexApi.expenses.listDetailedPage,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getExpenses>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getExpenses>>)
        : shouldUsePlaceholder && queryArgs !== 'skip'
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getExpenses(params)
      })
    };
  },

  useGetExpense: (
    expenseId: string,
    options?: ExpenseQueryOptions<
      Awaited<ReturnType<typeof functions.getExpense>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getExpense>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!expenseId;
    const queryArgs = useMemo(() => {
      if (!enabled || convexAuthedQuerySkip || !expenseId) {
        return 'skip' as const;
      }

      return { expenseId };
    }, [convexAuthedQuerySkip, enabled, expenseId]);
    const query = useConvexQuery(convexApi.expenses.get, queryArgs);

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getExpense>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getExpense>>)
        : shouldUsePlaceholder && queryArgs !== 'skip'
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getExpense(expenseId)
      })
    };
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
