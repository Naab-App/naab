import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import { keys } from './keys';
import { functions } from './requests';
import type {
  BugReportResponse,
  BugReportsQueryOptions,
  CreateBugReportReplayUploadUrlRequest,
  CreateBugReportReplayUploadUrlResponse,
  CreateBugReportRequest,
  CreateBugReportResponse,
  GetBugReportsQueryParams
} from './types';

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

  useCreateBugReport: (
    options?: MutationCallbacks<
      CreateBugReportResponse,
      CreateBugReportRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateBugReportResponse,
      Error,
      CreateBugReportRequest,
      void
    >({
      mutationKey: keys.create,
      mutationFn: functions.createBugReport,
      onMutate: async (variables) => {
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData<BugReportResponse>(keys.detail(data.id), data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const bugReports = hooks;
