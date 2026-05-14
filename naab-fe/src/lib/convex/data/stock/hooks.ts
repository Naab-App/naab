import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  removeStockItemFromCache,
  syncBranchStockToCache,
  syncStockItemToCache
} from '@/lib/convex/data/stock/cache-updates';
import {
  applyOptimisticBranchStockAdd,
  applyOptimisticBranchStockUpdate,
  applyOptimisticBulkRestock,
  applyOptimisticStockItemCreate,
  applyOptimisticStockItemDelete,
  applyOptimisticStockItemUpdate,
  replaceOptimisticStockItemCreate,
  replaceOptimisticStockItemUpdate
} from '@/lib/convex/data/stock/optimistics';
import { queries as stockQueries } from '@/lib/convex/data/stock/queries';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
  BranchStockResponse,
  BulkRestockOptimisticRequest,
  BulkRestockRequest,
  BulkRestockResponse,
  CreateStockItemRequest,
  CreateStockItemResponse,
  DeleteStockItemResponse,
  GenerateStockUploadUrlResponse,
  GetStockItemsQueryParams,
  StockQueryOptions,
  UpdateBranchStockRequest,
  UpdateBranchStockResponse,
  UpdateStockItemRequest,
  UpdateStockItemResponse
} from '@/lib/convex/data/stock/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { castConvexArgs } from '@/lib/convex/ids';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { useAction } from 'convex/react';
import { type FunctionArgs, getFunctionName } from 'convex/server';

const STOCK_QUERY_NAMES = new Set([
  getFunctionName(convexApi.stockItems.listPageForActiveClinic),
  getFunctionName(convexApi.stockItems.getForActiveClinic),
  getFunctionName(convexApi.stockItems.getBranchStocksForActiveClinic),
  getFunctionName(convexApi.dashboard.getStockOverviewForActiveClinic)
]);

export function isStockConvexQueryKey(queryKey: readonly unknown[]): boolean {
  return (
    queryKey[0] === 'convexQuery' &&
    typeof queryKey[1] === 'string' &&
    STOCK_QUERY_NAMES.has(queryKey[1])
  );
}

function invalidateStockConvexQueries(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => isStockConvexQueryKey(query.queryKey)
  });
}

function refreshStockQueriesInBackground(queryClient: QueryClient) {
  void invalidateStockConvexQueries(queryClient);
}

function syncBranchStocksFromMutationResponse(
  queryClient: QueryClient,
  data: unknown
): void {
  if (
    !data ||
    typeof data !== 'object' ||
    !('branchStocks' in data) ||
    !Array.isArray(data.branchStocks)
  ) {
    return;
  }

  for (const branchStock of data.branchStocks) {
    if (!branchStock || typeof branchStock !== 'object') {
      continue;
    }

    const stockItemId = (branchStock as { stockItemId?: unknown }).stockItemId;
    if (typeof stockItemId !== 'string') {
      continue;
    }

    syncBranchStockToCache(
      queryClient,
      stockItemId,
      branchStock as BranchStockResponse
    );
  }
}

export const hooks = {
  useGetStockItems: (
    params?: GetStockItemsQueryParams,
    options?: StockQueryOptions
  ) => {
    const query = useQuery({
      ...stockQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetStockItem: (stockItemId: string, options?: StockQueryOptions) => {
    const isEnabled = !!stockItemId && (options?.enabled ?? true);
    const query = useQuery({
      ...stockQueries.detail(stockItemId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetBranchStocks: (stockItemId: string, options?: StockQueryOptions) => {
    const isEnabled = !!stockItemId && (options?.enabled ?? true);
    const query = useQuery({
      ...stockQueries.branchStocks(stockItemId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGenerateStockUploadUrl: (
    options?: MutationCallbacks<
      GenerateStockUploadUrlResponse,
      { contentType: string } | void,
      void
    >
  ) => {
    const generateUploadUrl = useAction(
      convexApi.stockItems.generateUploadUrlForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: (body?: { contentType: string }) =>
        generateUploadUrl({
          contentType: body?.contentType ?? 'application/octet-stream'
        }),
      ...options
    });
  },

  useCreateStockItem: (
    options?: MutationCallbacks<
      CreateStockItemResponse,
      CreateStockItemRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const createStockItem = useConvexMutation(
      convexApi.stockItems.createForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: async (body: CreateStockItemRequest) => {
        const optimisticStockItem = applyOptimisticStockItemCreate(
          queryClient,
          body
        );

        try {
          const data = await createStockItem(
            castConvexArgs<
              FunctionArgs<typeof convexApi.stockItems.createForActiveClinic>
            >(body)
          );
          replaceOptimisticStockItemCreate(
            queryClient,
            optimisticStockItem,
            data
          );

          return data;
        } catch (error) {
          optimisticStockItem.rollback();
          refreshStockQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncStockItemToCache(queryClient, data);
        refreshStockQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateStockItem: (
    options?: MutationCallbacks<
      UpdateStockItemResponse,
      { stockItemId: string; body: UpdateStockItemRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateStockItem = useConvexMutation(
      convexApi.stockItems.updateForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: async ({ stockItemId, body }) => {
        const optimisticStockItem = applyOptimisticStockItemUpdate(
          queryClient,
          stockItemId,
          body
        );

        try {
          const data = await updateStockItem(
            castConvexArgs<
              FunctionArgs<typeof convexApi.stockItems.updateForActiveClinic>
            >({
              stockItemId,
              ...body
            })
          );
          replaceOptimisticStockItemUpdate(
            queryClient,
            optimisticStockItem,
            data
          );

          return data;
        } catch (error) {
          optimisticStockItem.rollback();
          refreshStockQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncStockItemToCache(queryClient, data);
        refreshStockQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteStockItem: (
    options?: MutationCallbacks<DeleteStockItemResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deleteStockItem = useConvexMutation(
      convexApi.stockItems.removeForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: async (stockItemId: string) => {
        const optimisticStockItem = applyOptimisticStockItemDelete(
          queryClient,
          stockItemId
        );

        try {
          return await deleteStockItem({ stockItemId });
        } catch (error) {
          optimisticStockItem.rollback();
          refreshStockQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        removeStockItemFromCache(queryClient, data.stockItemId);
        refreshStockQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAddBranchStock: (
    options?: MutationCallbacks<
      AddBranchStockResponse,
      { stockItemId: string; body: AddBranchStockRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const addBranchStock = useConvexMutation(
      convexApi.stockItems.addBranchStockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: async ({ stockItemId, body }) => {
        const optimisticStock = applyOptimisticBranchStockAdd(
          queryClient,
          stockItemId,
          body
        );

        try {
          const data = await addBranchStock({
            stockItemId,
            ...body
          });
          syncBranchStockToCache(queryClient, stockItemId, data);

          return data;
        } catch (error) {
          optimisticStock.rollback();
          refreshStockQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (_data, _variables, context) => {
        refreshStockQueriesInBackground(queryClient);
        await options?.onSuccess?.(_data, _variables, context);
      }
    });
  },

  useUpdateBranchStock: (
    options?: MutationCallbacks<
      UpdateBranchStockResponse,
      { stockItemId: string; branchId: string; body: UpdateBranchStockRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateBranchStock = useConvexMutation(
      convexApi.stockItems.updateBranchStockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: async ({ stockItemId, branchId, body }) => {
        const optimisticStock = applyOptimisticBranchStockUpdate(
          queryClient,
          stockItemId,
          branchId,
          body
        );

        try {
          const data = await updateBranchStock({
            stockItemId,
            branchId,
            ...body
          });
          syncBranchStockToCache(queryClient, stockItemId, data);

          return data;
        } catch (error) {
          optimisticStock.rollback();
          refreshStockQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (_data, _variables, context) => {
        refreshStockQueriesInBackground(queryClient);
        await options?.onSuccess?.(_data, _variables, context);
      }
    });
  },

  useBulkRestock: (
    options?: MutationCallbacks<
      BulkRestockResponse,
      BulkRestockOptimisticRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const bulkRestock = useConvexMutation(
      convexApi.stockItems.bulkRestockForActiveClinic
    );

    return useConvexMutationRequest({
      mutation: async (body: BulkRestockOptimisticRequest) => {
        const optimisticStock = applyOptimisticBulkRestock(queryClient, body);
        const { branchIds: _branchIds, ...mutationBody } = body;

        try {
          const data = await bulkRestock(mutationBody as BulkRestockRequest);
          syncBranchStocksFromMutationResponse(queryClient, data);

          return data;
        } catch (error) {
          optimisticStock.rollback();
          refreshStockQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await invalidateStockConvexQueries(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const stock = hooks;
