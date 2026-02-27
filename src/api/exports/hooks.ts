import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import type { MutationCallbacks } from '../common/types';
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
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getExports(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      ...options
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
    options?: MutationCallbacks<ExportJobResponse, CreateExportJobRequest>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createExport,
      onMutate: options?.onMutate,
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(keys.detail(data.id), data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useCancelExport: (options?: MutationCallbacks<ExportJobResponse, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.cancel,
      mutationFn: functions.cancelExport,
      onMutate: options?.onMutate,
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(keys.detail(data.id), data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};

export const exports = hooks;
