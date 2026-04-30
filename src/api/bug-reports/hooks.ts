import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import { keys } from './keys';
import { functions } from './requests';
import type {
  BugReportListItem,
  BugReportResponse,
  BugReportsListResponse,
  BugReportsQueryOptions,
  CreateBugReportReplayBookmarkRequest,
  CreateBugReportReplayBookmarkResponse,
  CreateBugReportReplayUploadUrlRequest,
  CreateBugReportReplayUploadUrlResponse,
  CreateBugReportRequest,
  CreateBugReportResponse,
  GetBugReportsQueryParams
} from './types';

interface BugReportOptimisticContext {
  previousLists: [readonly unknown[], BugReportsListResponse | undefined][];
  tempId: string;
}

function createBugReportListItem(
  bugReport: CreateBugReportRequest | CreateBugReportResponse,
  id: string
): BugReportListItem {
  const timestamp =
    bugReport.recordedAt && bugReport.recordedAt.length > 0
      ? bugReport.recordedAt
      : new Date().toISOString();
  const createdAt =
    'createdAt' in bugReport && typeof bugReport.createdAt === 'string'
      ? bugReport.createdAt
      : new Date().toISOString();
  const updatedAt =
    'updatedAt' in bugReport && typeof bugReport.updatedAt === 'string'
      ? bugReport.updatedAt
      : createdAt;

  const reportedByName =
    'reportedByName' in bugReport && typeof bugReport.reportedByName === 'string'
      ? bugReport.reportedByName
      : '';
  const reportedByEmail =
    'reportedByEmail' in bugReport && typeof bugReport.reportedByEmail === 'string'
      ? bugReport.reportedByEmail
      : '';

  return {
    id,
    title: bugReport.title,
    description: bugReport.description ?? null,
    currentUrl: bugReport.currentUrl,
    reportedByName,
    reportedByEmail,
    recordedAt: timestamp,
    durationMs: bugReport.durationMs,
    eventCount: bugReport.eventCount,
    replayContentType: bugReport.replayContentType,
    replaySizeBytes: bugReport.replaySizeBytes,
    createdAt,
    updatedAt
  };
}

function queryMatchesBugReport(
  queryKey: readonly unknown[],
  bugReport: BugReportListItem
): boolean {
  const params = queryKey[2] as GetBugReportsQueryParams | undefined;

  if (params?.page && params.page > 1) {
    return false;
  }

  const search = params?.search?.trim().toLowerCase();

  if (!search) {
    return true;
  }

  return [
    bugReport.title,
    bugReport.description ?? '',
    bugReport.currentUrl,
    bugReport.reportedByName,
    bugReport.reportedByEmail
  ]
    .join(' ')
    .toLowerCase()
    .includes(search);
}

function prependBugReportToLists(
  queryClient: ReturnType<typeof useQueryClient>,
  bugReport: BugReportListItem
): void {
  const listQueries = queryClient.getQueriesData<BugReportsListResponse>({
    queryKey: keys.lists()
  });

  listQueries.forEach(([queryKey, data]) => {
    if (!data || !queryMatchesBugReport(queryKey, bugReport)) {
      return;
    }

    const limit = data.meta?.limit;
    const nextData =
      typeof limit === 'number' && limit > 0
        ? [bugReport, ...data.data].slice(0, limit)
        : [bugReport, ...data.data];

    queryClient.setQueryData<BugReportsListResponse>(queryKey, {
      ...data,
      data: nextData,
      meta: {
        ...data.meta,
        total: data.meta.total + 1
      }
    });
  });
}

function replaceBugReportInLists(
  queryClient: ReturnType<typeof useQueryClient>,
  tempId: string,
  bugReport: BugReportListItem
): void {
  const listQueries = queryClient.getQueriesData<BugReportsListResponse>({
    queryKey: keys.lists()
  });

  listQueries.forEach(([queryKey, data]) => {
    if (!data) {
      return;
    }

    const existingIndex = data.data.findIndex((item) => item.id === tempId);

    if (existingIndex === -1) {
      return;
    }

    const nextData = [...data.data];
    nextData[existingIndex] = bugReport;

    queryClient.setQueryData<BugReportsListResponse>(queryKey, {
      ...data,
      data: nextData
    });
  });
}

export const hooks = {
  useGetBugReports: (
    params?: GetBugReportsQueryParams,
    options?: BugReportsQueryOptions<
      Awaited<ReturnType<typeof functions.getBugReports>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getBugReports(params),
      ...options
    });
  },

  useGetBugReport: (
    bugReportId: string,
    options?: BugReportsQueryOptions<
      Awaited<ReturnType<typeof functions.getBugReport>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(bugReportId),
      queryFn: () => functions.getBugReport(bugReportId),
      enabled: !!bugReportId,
      ...options
    });
  },

  useGetBugReportReplayUrl: (
    bugReportId: string,
    options?: BugReportsQueryOptions<
      Awaited<ReturnType<typeof functions.getBugReportReplayUrl>>
    >
  ) => {
    return useQuery({
      queryKey: keys.replayUrl(bugReportId),
      queryFn: () => functions.getBugReportReplayUrl(bugReportId),
      enabled: !!bugReportId,
      ...options
    });
  },

  useGetBugReportReplayBookmarks: (
    bugReportId: string,
    options?: BugReportsQueryOptions<
      Awaited<ReturnType<typeof functions.getBugReportReplayBookmarks>>
    >
  ) => {
    return useQuery({
      queryKey: keys.replayBookmarksFor(bugReportId),
      queryFn: () => functions.getBugReportReplayBookmarks(bugReportId),
      enabled: !!bugReportId,
      ...options
    });
  },

  useCreateBugReportReplayUploadUrl: (
    options?: MutationCallbacks<
      CreateBugReportReplayUploadUrlResponse,
      CreateBugReportReplayUploadUrlRequest,
      void
    >
  ) => {
    return useMutation<
      CreateBugReportReplayUploadUrlResponse,
      Error,
      CreateBugReportReplayUploadUrlRequest,
      void
    >({
      mutationKey: keys.replayUploadUrl,
      mutationFn: functions.createBugReportReplayUploadUrl,
      onMutate: async (variables) => {
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCreateBugReportReplayBookmark: (
    bugReportId: string,
    options?: MutationCallbacks<
      CreateBugReportReplayBookmarkResponse,
      CreateBugReportReplayBookmarkRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateBugReportReplayBookmarkResponse,
      Error,
      CreateBugReportReplayBookmarkRequest,
      void
    >({
      mutationFn: (body) =>
        functions.createBugReportReplayBookmark(bugReportId, body),
      onMutate: async (variables) => {
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        void queryClient.invalidateQueries({
          queryKey: keys.replayBookmarksFor(bugReportId)
        });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCreateBugReport: (
    options?: MutationCallbacks<
      CreateBugReportResponse,
      CreateBugReportRequest,
      BugReportOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateBugReportResponse,
      Error,
      CreateBugReportRequest,
      BugReportOptimisticContext
    >({
      mutationKey: keys.create,
      mutationFn: functions.createBugReport,
      onMutate: async (variables) => {
        await queryClient.cancelQueries({
          queryKey: keys.lists(),
          exact: false
        });

        const previousLists = queryClient.getQueriesData<BugReportsListResponse>(
          {
            queryKey: keys.lists()
          }
        );
        const tempId = `temp-bug-report-${crypto.randomUUID()}`;

        prependBugReportToLists(
          queryClient,
          createBugReportListItem(variables, tempId)
        );
        await options?.onMutate?.(variables);

        return { previousLists, tempId };
      },
      onError: (error, variables, context) => {
        context?.previousLists.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData<BugReportResponse>(keys.detail(data.id), data);
        if (context) {
          replaceBugReportInLists(
            queryClient,
            context.tempId,
            createBugReportListItem(data, data.id)
          );
        }
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const bugReports = hooks;
