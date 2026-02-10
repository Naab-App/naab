import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { getNextPageParam } from '../common';
import {
  type BulkRestockOptimisticContext,
  onErrorBulkRestock,
  onErrorStock,
  onMutateBulkRestock,
  onMutateCreateStock,
  onMutateDeleteStock,
  onMutateUpdateStock,
  onSettledBulkRestock,
  onSettledStock,
  type StockOptimisticContext
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
  BulkRestockRequest,
  BulkRestockResponse,
  CreateStockItemRequest,
  CreateStockItemResponse,
  GetStockItemsQueryParams,
  StockQueryOptions,
  UpdateBranchStockRequest,
  UpdateBranchStockResponse,
  UpdateStockItemRequest,
  UpdateStockItemResponse
} from './types';

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (
    error: Error,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

export const hooks = {
  useGetStockItems: (
    params?: GetStockItemsQueryParams,
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockItems>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getStockItems(params),
      ...options
    });
  },

  useInfiniteStockItems: (
    params?: Omit<GetStockItemsQueryParams, 'page'>,
    options?: { enabled?: boolean; limit?: number }
  ) => {
    const limit = options?.limit ?? 10;
    return useInfiniteQuery({
      queryKey: keys.infiniteList({ ...params, limit }),
      queryFn: ({ pageParam }) =>
        functions.getStockItems({
          ...params,
          page: pageParam,
          limit
        }),
      initialPageParam: 1,
      getNextPageParam,
      enabled: options?.enabled ?? true
    });
  },

  useGetStockItem: (
    stockItemId: string,
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockItem>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(stockItemId),
      queryFn: () => functions.getStockItem(stockItemId),
      enabled: !!stockItemId,
      ...options
    });
  },

  useCreateStockItem: (
    options?: MutationCallbacks<
      CreateStockItemResponse,
      CreateStockItemRequest,
      StockOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createStockItem,
      onMutate: async (newStock) => {
        const context = await onMutateCreateStock(queryClient, newStock);
        await options?.onMutate?.(newStock);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorStock(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledStock(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateStockItem: (
    options?: MutationCallbacks<
      UpdateStockItemResponse,
      { stockItemId: string; body: UpdateStockItemRequest },
      StockOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    type Variables = { stockItemId: string; body: UpdateStockItemRequest };
    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ stockItemId, body }: Variables) =>
        functions.updateStockItem(stockItemId, body),
      onMutate: async (variables: Variables) => {
        const context = await onMutateUpdateStock(
          queryClient,
          variables.stockItemId,
          variables.body
        );
        await options?.onMutate?.(variables);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorStock(queryClient, variables.stockItemId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledStock(queryClient, variables.stockItemId);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteStockItem: (
    options?: MutationCallbacks<void, string, StockOptimisticContext>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.delete,
      mutationFn: async (stockItemId: string) => {
        await functions.deleteStockItem(stockItemId);
      },
      onMutate: async (stockItemId) => {
        const context = await onMutateDeleteStock(queryClient, stockItemId);
        await options?.onMutate?.(stockItemId);
        return context;
      },
      onError: (error, stockItemId, context) => {
        onErrorStock(queryClient, stockItemId, context);
        options?.onError?.(error, stockItemId, context);
      },
      onSettled: (data, error, stockItemId, context) => {
        onSettledStock(queryClient, stockItemId);
        queryClient.removeQueries({ queryKey: keys.detail(stockItemId) });
        options?.onSettled?.(data, error, stockItemId, context);
      },
      onSuccess: (data, stockItemId, context) => {
        options?.onSuccess?.(data, stockItemId, context);
      }
    });
  },

  useGetBranchStocks: (
    stockItemId: string,
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getBranchStocks>>
    >
  ) => {
    return useQuery({
      queryKey: keys.branchStockList(stockItemId),
      queryFn: () => functions.getBranchStocks(stockItemId),
      enabled: !!stockItemId,
      ...options
    });
  },

  useAddBranchStock: (
    options?: MutationCallbacks<
      AddBranchStockResponse,
      { stockItemId: string; body: AddBranchStockRequest },
      unknown
    >
  ) => {
    const queryClient = useQueryClient();
    type Variables = { stockItemId: string; body: AddBranchStockRequest };
    return useMutation({
      mutationKey: keys.addBranchStock,
      mutationFn: ({ stockItemId, body }: Variables) =>
        functions.addBranchStock(stockItemId, body),
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: keys.branchStockList(variables.stockItemId)
        });
        queryClient.invalidateQueries({
          queryKey: keys.detail(variables.stockItemId)
        });
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useUpdateBranchStock: (
    options?: MutationCallbacks<
      UpdateBranchStockResponse,
      { stockItemId: string; branchId: string; body: UpdateBranchStockRequest },
      unknown
    >
  ) => {
    const queryClient = useQueryClient();
    type Variables = {
      stockItemId: string;
      branchId: string;
      body: UpdateBranchStockRequest;
    };
    return useMutation({
      mutationKey: keys.updateBranchStock,
      mutationFn: ({ stockItemId, branchId, body }: Variables) =>
        functions.updateBranchStock(stockItemId, branchId, body),
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: keys.branchStockList(variables.stockItemId)
        });
        queryClient.invalidateQueries({
          queryKey: keys.detail(variables.stockItemId)
        });
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useBulkRestock: (
    options?: MutationCallbacks<
      BulkRestockResponse,
      BulkRestockRequest,
      BulkRestockOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.bulkRestock,
      mutationFn: functions.bulkRestock,
      onMutate: async (variables) => {
        const context = await onMutateBulkRestock(queryClient, variables);
        await options?.onMutate?.(variables);
        return context;
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorBulkRestock(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledBulkRestock(queryClient, variables.recordExpense);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useGetStockCategories: (
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockCategories>>
    >
  ) => {
    return useQuery({
      queryKey: keys.categories(),
      queryFn: () => functions.getStockCategories(),
      ...options
    });
  },

  useGetStockVendors: (
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockVendors>>
    >
  ) => {
    return useQuery({
      queryKey: keys.vendors(),
      queryFn: () => functions.getStockVendors(),
      ...options
    });
  }
};

export const stock = hooks;
