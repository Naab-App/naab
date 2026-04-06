import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  type CancelExportOptimisticContext,
  type CreateExportOptimisticContext,
  onErrorCancelExport,
  onErrorCreateExport,
  onMutateCancelExport,
  onMutateCreateExport,
  onSuccessCancelExport,
  onSuccessCreateExport
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateExportJobRequest,
  ExportJobResponse,
  ExportsQueryOptions,
  GetExportJobsQueryParams
} from './types';

export const hooks = {
  useGetExports: (
    params?: GetExportJobsQueryParams,
    options?: ExportsQueryOptions<
      Awaited<ReturnType<typeof functions.getExports>>
    >
  ) => {
    const queryClient = useQueryClient();
    const { placeholderData, ...queryOptions } = options ?? {};

    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getExports(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        keys.lists(),
        placeholderData
      ),
      ...queryOptions
    });
  },

  useGetExport: (
    exportId: string,
    options?: ExportsQueryOptions<
      Awaited<ReturnType<typeof functions.getExport>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(exportId),
      queryFn: () => functions.getExport(exportId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: !!exportId,
      ...options
    });
  },

  useCreateExport: (
    options?: MutationCallbacks<
      ExportJobResponse,
      CreateExportJobRequest,
      CreateExportOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createExport,
      onMutate: async (variables) => {
        const context = await onMutateCreateExport(queryClient, variables);
        await options?.onMutate?.(variables);

        return context;
      },
      onSuccess: (data, variables, context) => {
        onSuccessCreateExport(queryClient, data, context);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorCreateExport(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useCancelExport: (
    options?: MutationCallbacks<
      ExportJobResponse,
      string,
      CancelExportOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.cancel,
      mutationFn: functions.cancelExport,
      onMutate: async (exportId) => {
        const context = await onMutateCancelExport(queryClient, exportId);
        await options?.onMutate?.(exportId);

        return context;
      },
      onSuccess: (data, variables, context) => {
        onSuccessCancelExport(queryClient, data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorCancelExport(queryClient, variables, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};

export const exports = hooks;
