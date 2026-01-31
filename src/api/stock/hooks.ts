import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type BulkRestockOptimisticContext,
  type StockOptimisticContext,
  onErrorBulkRestock,
  onErrorStock,
  onMutateBulkRestock,
  onMutateCreateStock,
  onMutateDeleteStock,
  onMutateUpdateStock,
  onSettledBulkRestock,
  onSettledStock
} from './cache-utils';
import { stockKeys } from './keys';
import {
  addBranchStockFn,
  bulkRestockFn,
  createStockItemFn,
  deleteStockItemFn,
  getBranchStocksFn,
  getStockCategoriesFn,
  getStockItemFn,
  getStockItemsFn,
  getStockVendorsFn,
  updateBranchStockFn,
  updateStockItemFn
} from './requests';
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

export const stock = {
  // Stock Item queries
  useGetStockItems: (
    params?: GetStockItemsQueryParams,
    options?: StockQueryOptions<Awaited<ReturnType<typeof getStockItemsFn>>>
  ) => {
    return useQuery({
      queryKey: stockKeys.list(params),
      queryFn: () => getStockItemsFn(params),
      ...options
    });
  },

  useGetStockItem: (
    stockItemId: string,
    options?: StockQueryOptions<Awaited<ReturnType<typeof getStockItemFn>>>
  ) => {
    return useQuery({
      queryKey: stockKeys.detail(stockItemId),
      queryFn: () => getStockItemFn(stockItemId),
      enabled: !!stockItemId,
      ...options
    });
  },

  // Stock Item mutations
  useCreateStockItem: (
    options?: MutationCallbacks<
      CreateStockItemResponse,
      CreateStockItemRequest,
      StockOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: stockKeys.create,
      mutationFn: createStockItemFn,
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
      mutationKey: stockKeys.update,
      mutationFn: ({ stockItemId, body }: Variables) =>
        updateStockItemFn(stockItemId, body),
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
      mutationKey: stockKeys.delete,
      mutationFn: async (stockItemId: string) => {
        await deleteStockItemFn(stockItemId);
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
        queryClient.removeQueries({ queryKey: stockKeys.detail(stockItemId) });
        options?.onSettled?.(data, error, stockItemId, context);
      },
      onSuccess: (data, stockItemId, context) => {
        options?.onSuccess?.(data, stockItemId, context);
      }
    });
  },

  // Branch Stock queries
  useGetBranchStocks: (
    stockItemId: string,
    options?: StockQueryOptions<Awaited<ReturnType<typeof getBranchStocksFn>>>
  ) => {
    return useQuery({
      queryKey: stockKeys.branchStockList(stockItemId),
      queryFn: () => getBranchStocksFn(stockItemId),
      enabled: !!stockItemId,
      ...options
    });
  },

  // Branch Stock mutations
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
      mutationKey: stockKeys.addBranchStock,
      mutationFn: ({ stockItemId, body }: Variables) =>
        addBranchStockFn(stockItemId, body),
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: stockKeys.branchStockList(variables.stockItemId)
        });
        queryClient.invalidateQueries({
          queryKey: stockKeys.detail(variables.stockItemId)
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
      mutationKey: stockKeys.updateBranchStock,
      mutationFn: ({ stockItemId, branchId, body }: Variables) =>
        updateBranchStockFn(stockItemId, branchId, body),
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: stockKeys.branchStockList(variables.stockItemId)
        });
        queryClient.invalidateQueries({
          queryKey: stockKeys.detail(variables.stockItemId)
        });
        queryClient.invalidateQueries({ queryKey: stockKeys.lists() });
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
      mutationKey: stockKeys.bulkRestock,
      mutationFn: bulkRestockFn,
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

  // Autocomplete queries
  useGetStockCategories: (
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof getStockCategoriesFn>>
    >
  ) => {
    return useQuery({
      queryKey: stockKeys.categories(),
      queryFn: () => getStockCategoriesFn(),
      ...options
    });
  },

  useGetStockVendors: (
    options?: StockQueryOptions<Awaited<ReturnType<typeof getStockVendorsFn>>>
  ) => {
    return useQuery({
      queryKey: stockKeys.vendors(),
      queryFn: () => getStockVendorsFn(),
      ...options
    });
  }
};
