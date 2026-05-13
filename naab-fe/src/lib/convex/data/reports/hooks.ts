import { api as convexApi } from '@/lib/convex/api';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/cache-updates';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticExportJobCancel,
  applyOptimisticExportJobCreate,
  replaceOptimisticExportJobCreate,
  syncExportJobToCache
} from '@/lib/convex/data/reports/optimistics';
import { queries as reportQueries } from '@/lib/convex/data/reports/queries';
import type {
  CancelExportJobRequest,
  CancelExportJobResponse,
  CreateExportJobRequest,
  CreateExportJobResponse,
  ExportJobListResponse,
  GetExportJobsQueryParams,
  ReportBranchesResponse,
  ReportsQueryOptions
} from '@/lib/convex/data/reports/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const DEFAULT_EXPORT_LIST_LIMIT = 50;
const EXPORT_QUERY_NAMES = new Set([
  getFunctionName(convexApi.exports.list),
  getFunctionName(convexApi.exports.get)
]);

const EMPTY_EXPORT_JOB_LIST_RESPONSE: ExportJobListResponse = {
  data: [],
  meta: {
    page: 1,
    limit: DEFAULT_EXPORT_LIST_LIMIT,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false
  }
};

const EMPTY_REPORT_BRANCHES: ReportBranchesResponse = [];

function invalidateExportQueries(queryClient: QueryClient): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    EXPORT_QUERY_NAMES
  );
}

function refreshExportQueriesInBackground(queryClient: QueryClient) {
  void invalidateExportQueries(queryClient);
}

export const hooks = {
  useGetExportJobs: (
    params?: GetExportJobsQueryParams,
    options?: ReportsQueryOptions
  ) => {
    const query = useQuery({
      ...reportQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      data: query.data ?? EMPTY_EXPORT_JOB_LIST_RESPONSE,
      isPending: (options?.enabled ?? true) && query.isPending,
      isLoading: (options?.enabled ?? true) && query.isLoading
    };
  },

  useGetExportJob: (
    exportJobId: string | undefined,
    options?: ReportsQueryOptions
  ) => {
    const isEnabled = !!exportJobId && (options?.enabled ?? true);
    const query = useQuery({
      ...reportQueries.detail(exportJobId ?? '', isEnabled)
    });

    return {
      ...query,
      data: query.data ?? null,
      isPending: isEnabled && query.isPending,
      isLoading: isEnabled && query.isLoading
    };
  },

  useGetReportBranches: (options?: ReportsQueryOptions) => {
    const query = branchesHooks.useGetBranchCollection(undefined, options);

    return {
      ...query,
      data: query.data ?? EMPTY_REPORT_BRANCHES,
      isPending: (options?.enabled ?? true) && query.isPending,
      isLoading: (options?.enabled ?? true) && query.isLoading
    };
  },

  useCreateExportJob: (
    options?: MutationCallbacks<
      CreateExportJobResponse,
      CreateExportJobRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const currentUser = authHooks.useGetCurrentUser();
    const createExportJob = useConvexMutation(convexApi.exports.create);

    return useConvexMutationRequest({
      mutation: async (body: CreateExportJobRequest) => {
        const optimisticExportJob = applyOptimisticExportJobCreate(
          queryClient,
          body,
          currentUser.data ?? null
        );

        try {
          const data = await createExportJob(body);
          replaceOptimisticExportJobCreate(
            queryClient,
            optimisticExportJob,
            data
          );

          return data;
        } catch (error) {
          optimisticExportJob.rollback();
          refreshExportQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncExportJobToCache(queryClient, data);
        refreshExportQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCancelExportJob: (
    options?: MutationCallbacks<
      CancelExportJobResponse,
      CancelExportJobRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const cancelExportJob = useConvexMutation(convexApi.exports.cancel);

    return useConvexMutationRequest({
      mutation: async (body: CancelExportJobRequest) => {
        const optimisticExportJob = applyOptimisticExportJobCancel(
          queryClient,
          body
        );

        try {
          return await cancelExportJob(body);
        } catch (error) {
          optimisticExportJob.rollback();
          refreshExportQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncExportJobToCache(queryClient, data);
        refreshExportQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const reports = hooks;
