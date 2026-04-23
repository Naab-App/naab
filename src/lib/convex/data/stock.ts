import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation } from '@/lib/convex/mutation-state';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { functions } from '@/lib/convex/data/requests/stock';
import type {
  AddBranchStockRequest,
  AddBranchStockResponse,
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
} from '@/lib/convex/api';

type InfiniteData<T> = { pages: T[]; pageParams: unknown[] };

function resolveStockQueryEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetStockItems: (
    params?: GetStockItemsQueryParams,
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockItems>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getStockItems>> | undefined
    >(undefined);
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const normalizedParams = params ?? {};
    const liveList = useConvexQuery(
      convexApi.stockItems.listPageForActiveClinic,
      isEnabled ? normalizedParams : 'skip'
    );

    if (liveList !== undefined) {
      previousDataRef.current = liveList as Awaited<
        ReturnType<typeof functions.getStockItems>
      >;
    }

    const data =
      liveList !== undefined
        ? (liveList as Awaited<ReturnType<typeof functions.getStockItems>>)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getStockItems(params)
      }),
      ...rest
    };
  },

  useInfiniteStockItems: (
    params?: Omit<GetStockItemsQueryParams, 'page'>,
    options?: { enabled?: boolean; limit?: number }
  ) => {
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

    const data = useMemo(() => {
      if (!liveList) {
        return undefined;
      }

      return {
        pages: [liveList],
        pageParams: [1]
      } satisfies InfiniteData<StockItemListResponse>;
    }, [liveList]);

    const isPending =
      isEnabled && (convexAuthedQuerySkip || liveList === undefined);

    return {
      data,
      isPending,
      fetchNextPage: async () => undefined,
      hasNextPage: false,
      isFetchingNextPage: false
    };
  },

  useGetStockItem: (
    stockItemId: string,
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockItem>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getStockItem>> | undefined
    >(undefined);
    const { enabled, ...rest } = options ?? {};
    const isEnabled =
      Boolean(stockItemId) &&
      resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveStockItem = useConvexQuery(
      convexApi.stockItems.getForActiveClinic,
      isEnabled ? { stockItemId } : 'skip'
    );

    if (liveStockItem !== undefined) {
      previousDataRef.current = liveStockItem as Awaited<
        ReturnType<typeof functions.getStockItem>
      >;
    }

    const data =
      liveStockItem !== undefined
        ? (liveStockItem as Awaited<ReturnType<typeof functions.getStockItem>>)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getStockItem(stockItemId)
      }),
      ...rest
    };
  },

  useCreateStockItem: (
    options?: MutationCallbacks<CreateStockItemResponse, CreateStockItemRequest>
  ) => {
    return useMutation({
      mutationKey: ['stock', 'create'] as const,
      mutationFn: functions.createStockItem,
      onSuccess: (data, variables, context) => {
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
    return useMutation({
      mutationKey: ['stock', 'update'] as const,
      mutationFn: ({
        stockItemId,
        body
      }: {
        stockItemId: string;
        body: UpdateStockItemRequest;
      }) => functions.updateStockItem(stockItemId, body),
      onSuccess: (data, variables, context) => {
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
    return useMutation({
      mutationKey: ['stock', 'delete'] as const,
      mutationFn: functions.deleteStockItem,
      onSuccess: (data, stockItemId, context) => {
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
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getBranchStocks>> | undefined
    >(undefined);
    const { enabled, ...rest } = options ?? {};
    const isEnabled =
      Boolean(stockItemId) &&
      resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveBranchStocks = useConvexQuery(
      convexApi.stockItems.getBranchStocksForActiveClinic,
      isEnabled ? { stockItemId } : 'skip'
    );

    if (liveBranchStocks !== undefined) {
      previousDataRef.current = liveBranchStocks as Awaited<
        ReturnType<typeof functions.getBranchStocks>
      >;
    }

    const data =
      liveBranchStocks !== undefined
        ? (liveBranchStocks as Awaited<
            ReturnType<typeof functions.getBranchStocks>
          >)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getBranchStocks(stockItemId)
      }),
      ...rest
    };
  },

  useAddBranchStock: (
    options?: MutationCallbacks<
      AddBranchStockResponse,
      { stockItemId: string; body: AddBranchStockRequest }
    >
  ) => {
    return useMutation({
      mutationKey: ['stock', 'branchStock', 'add'] as const,
      mutationFn: ({
        stockItemId,
        body
      }: {
        stockItemId: string;
        body: AddBranchStockRequest;
      }) => functions.addBranchStock(stockItemId, body),
      onSuccess: (data, variables, context) => {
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
    return useMutation({
      mutationKey: ['stock', 'branchStock', 'update'] as const,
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
    return useMutation({
      mutationKey: ['stock', 'bulkRestock'] as const,
      mutationFn: functions.bulkRestock,
      onSuccess: (data, variables, context) => {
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
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getStockCategories>> | undefined
    >(undefined);
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveCategories = useConvexQuery(
      convexApi.stockItems.listCategoriesForActiveClinic,
      isEnabled ? {} : 'skip'
    );

    if (liveCategories !== undefined) {
      previousDataRef.current = liveCategories as Awaited<
        ReturnType<typeof functions.getStockCategories>
      >;
    }

    const data =
      liveCategories !== undefined
        ? (liveCategories as Awaited<
            ReturnType<typeof functions.getStockCategories>
          >)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getStockCategories()
      }),
      ...rest
    };
  },

  useGetStockVendors: (
    options?: StockQueryOptions<
      Awaited<ReturnType<typeof functions.getStockVendors>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getStockVendors>> | undefined
    >(undefined);
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveStockQueryEnabled(convexAuthedQuerySkip, enabled);
    const liveVendors = useConvexQuery(
      convexApi.stockItems.listVendorsForActiveClinic,
      isEnabled ? {} : 'skip'
    );

    if (liveVendors !== undefined) {
      previousDataRef.current = liveVendors as Awaited<
        ReturnType<typeof functions.getStockVendors>
      >;
    }

    const data =
      liveVendors !== undefined
        ? (liveVendors as Awaited<ReturnType<typeof functions.getStockVendors>>)
        : convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip || (isEnabled && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({ data: await functions.getStockVendors() }),
      ...rest
    };
  }
};

export const stock = hooks;
