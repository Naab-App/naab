import { useEffect, useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery, useQueryClient } from '@/lib/convex/live-state';
import { useQuery as useConvexQuery } from 'convex/react';
import type { InfiniteData } from '@/lib/convex/live-state';
import type { MutationCallbacks } from '../common/types';
import { dashboardKeys } from '../dashboard/keys';
import { expenseKeys } from '../expenses/keys';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
  BranchStockListResponse,
  BulkRestockRequest,
  BulkRestockResponse,
  CreateStockItemRequest,
  CreateStockItemResponse,
  GetStockItemsQueryParams,
  StockItemListResponse,
  StockQueryOptions,
  UpdateBranchStockRequest,
  UpdateBranchStockResponse,
  UpdateStockItemRequest,
  UpdateStockItemResponse
} from '../common/api-types';

function resolveStockQueryEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

function invalidateStockCaches(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: keys.all });
  void queryClient.invalidateQueries({
    queryKey: dashboardKeys.stockOverview()
  });
}

export const hooks = {
  useGetStockItems: (
    params?: GetStockItemsQueryParams,
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockItems>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const normalizedParams = params ?? {};
    const liveList = useConvexQuery(
      convexApi.stockItems.listPageForActiveClinic,
      isEnabled ? normalizedParams : 'skip'
    );

    useEffect(() => {
      if (!liveList) {
        return;
      }

      queryClient.setQueryData(keys.list(params), liveList);
    }, [liveList, params, queryClient]);

    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getStockItems(params),
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useInfiniteStockItems: (
    params?: Omit<GetStockItemsQueryParams, 'page'>,
    options?: { enabled?: boolean; limit?: number }
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const limit = options?.limit ?? 250;
    const queryParams = useMemo(
      () => ({ ...(params ?? {}), page: 1, limit }),
      [limit, params]
    );
    const isEnabled = resolveStockQueryEnabled(
      convexAuthedQuerySkip,
      options?.enabled
    );
    const liveList = useConvexQuery(
      convexApi.stockItems.listPageForActiveClinic,
      isEnabled ? queryParams : 'skip'
    );

    useEffect(() => {
      if (!liveList) {
        return;
      }

      queryClient.setQueryData(
        keys.infiniteList({ ...(params ?? {}), limit }),
        {
          pages: [liveList],
          pageParams: [1]
        } satisfies InfiniteData<StockItemListResponse>
      );
    }, [limit, liveList, params, queryClient]);

    const data = useMemo(() => {
      if (!liveList) {
        return undefined;
      }

      return {
        pages: [liveList],
        pageParams: [1]
      } satisfies InfiniteData<StockItemListResponse>;
    }, [liveList]);

    return {
      data,
      isLoading: isEnabled && liveList === undefined,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: async () => undefined
    };
  },

  useGetStockItem: (
    stockItemId: string,
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockItem>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled =
      Boolean(stockItemId) &&
      resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveStockItem = useConvexQuery(
      convexApi.stockItems.getForActiveClinic,
      isEnabled ? { stockItemId } : 'skip'
    );

    useEffect(() => {
      if (!liveStockItem) {
        return;
      }

      queryClient.setQueryData(keys.detail(stockItemId), liveStockItem);
    }, [liveStockItem, queryClient, stockItemId]);

    return useQuery({
      queryKey: keys.detail(stockItemId),
      queryFn: () => functions.getStockItem(stockItemId),
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useCreateStockItem: (
    options?: MutationCallbacks<CreateStockItemResponse, CreateStockItemRequest>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createStockItem,
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(keys.detail(data.id), data);
        invalidateStockCaches(queryClient);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useUpdateStockItem: (
    options?: MutationCallbacks<
      UpdateStockItemResponse,
      { stockItemId: string; body: UpdateStockItemRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({
        stockItemId,
        body
      }: {
        stockItemId: string;
        body: UpdateStockItemRequest;
      }) => functions.updateStockItem(stockItemId, body),
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(keys.detail(variables.stockItemId), data);
        invalidateStockCaches(queryClient);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeleteStockItem: (
    options?: MutationCallbacks<{ stockItemId: string }, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: functions.deleteStockItem,
      onSuccess: (data, stockItemId, context) => {
        queryClient.removeQueries({ queryKey: keys.detail(stockItemId) });
        queryClient.removeQueries({
          queryKey: keys.branchStockList(stockItemId)
        });
        invalidateStockCaches(queryClient);
        options?.onSuccess?.(data, stockItemId, context);
      },
      onError: (error, stockItemId, context) => {
        options?.onError?.(error, stockItemId, context);
      },
      onSettled: (data, error, stockItemId, context) => {
        options?.onSettled?.(data, error, stockItemId, context);
      }
    });
  },

  useGetBranchStocks: (
    stockItemId: string,
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getBranchStocks>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled =
      Boolean(stockItemId) &&
      resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveBranchStocks = useConvexQuery(
      convexApi.stockItems.getBranchStocksForActiveClinic,
      isEnabled ? { stockItemId } : 'skip'
    );

    useEffect(() => {
      if (!liveBranchStocks) {
        return;
      }

      queryClient.setQueryData(
        keys.branchStockList(stockItemId),
        liveBranchStocks
      );
    }, [liveBranchStocks, queryClient, stockItemId]);

    return useQuery({
      queryKey: keys.branchStockList(stockItemId),
      queryFn: () => functions.getBranchStocks(stockItemId),
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useAddBranchStock: (
    options?: MutationCallbacks<
      AddBranchStockResponse,
      { stockItemId: string; body: AddBranchStockRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.addBranchStock,
      mutationFn: ({
        stockItemId,
        body
      }: {
        stockItemId: string;
        body: AddBranchStockRequest;
      }) => functions.addBranchStock(stockItemId, body),
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData<BranchStockListResponse>(
          keys.branchStockList(variables.stockItemId),
          (current) => {
            if (!current) {
              return { data: [data] };
            }

            return {
              data: [
                ...current.data.filter(
                  (item) => item.branchId !== data.branchId
                ),
                data
              ]
            };
          }
        );
        invalidateStockCaches(queryClient);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdateBranchStock: (
    options?: MutationCallbacks<
      UpdateBranchStockResponse,
      { stockItemId: string; branchId: string; body: UpdateBranchStockRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.updateBranchStock,
      mutationFn: ({
        stockItemId,
        branchId,
        body
      }: {
        stockItemId: string;
        branchId: string;
        body: UpdateBranchStockRequest;
      }) => functions.updateBranchStock(stockItemId, branchId, body),
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData<BranchStockListResponse>(
          keys.branchStockList(variables.stockItemId),
          (current) => {
            if (!current) {
              return { data: [data] };
            }

            return {
              data: current.data.map((item) =>
                item.branchId === data.branchId ? data : item
              )
            };
          }
        );
        invalidateStockCaches(queryClient);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useBulkRestock: (
    options?: MutationCallbacks<BulkRestockResponse, BulkRestockRequest>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.bulkRestock,
      mutationFn: functions.bulkRestock,
      onSuccess: (data, variables, context) => {
        invalidateStockCaches(queryClient);
        if (variables.recordExpense) {
          void queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
          void queryClient.invalidateQueries({
            queryKey: dashboardKeys.cashFlow('weekly')
          });
          void queryClient.invalidateQueries({
            queryKey: dashboardKeys.cashFlow('monthly')
          });
        }
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useGetStockCategories: (
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockCategories>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveCategories = useConvexQuery(
      convexApi.stockItems.listCategoriesForActiveClinic,
      isEnabled ? {} : 'skip'
    );

    useEffect(() => {
      if (!liveCategories) {
        return;
      }

      queryClient.setQueryData(keys.categories(), liveCategories);
    }, [liveCategories, queryClient]);

    return useQuery({
      queryKey: keys.categories(),
      queryFn: () => functions.getStockCategories(),
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useGetStockVendors: (
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockVendors>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveVendors = useConvexQuery(
      convexApi.stockItems.listVendorsForActiveClinic,
      isEnabled ? {} : 'skip'
    );

    useEffect(() => {
      if (!liveVendors) {
        return;
      }

      queryClient.setQueryData(keys.vendors(), liveVendors);
    }, [liveVendors, queryClient]);

    return useQuery({
      queryKey: keys.vendors(),
      queryFn: () => functions.getStockVendors(),
      enabled: isEnabled,
      ...queryOptions
    });
  }
};

export const stock = hooks;
