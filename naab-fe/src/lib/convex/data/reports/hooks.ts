import { api as convexApi } from '@/lib/convex/api';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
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
import { useQuery } from '@tanstack/react-query';

const DEFAULT_EXPORT_LIST_LIMIT = 50;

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
    const createExportJob = useConvexMutation(convexApi.exports.create);

    return useConvexMutationRequest({
      mutation: (body: CreateExportJobRequest) => createExportJob(body),
      ...options
    });
  },

  useCancelExportJob: (
    options?: MutationCallbacks<
      CancelExportJobResponse,
      CancelExportJobRequest,
      void
    >
  ) => {
    const cancelExportJob = useConvexMutation(convexApi.exports.cancel);

    return useConvexMutationRequest({
      mutation: (body: CancelExportJobRequest) => cancelExportJob(body),
      ...options
    });
  }
};

export const reports = hooks;
