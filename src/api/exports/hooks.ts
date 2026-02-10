import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateExportJobRequest,
  ExportJobResponse,
  ExportsQueryOptions,
  GetExportJobsQueryParams
} from './types';

interface MutationCallbacks<TData, TVariables> {
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: Error, variables: TVariables) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables
  ) => void;
}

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
      onSuccess: (data, variables) => {
        queryClient.setQueryData(keys.detail(data.id), data);
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables);
      }
    });
  },

  useCancelExport: (options?: MutationCallbacks<ExportJobResponse, string>) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.cancel,
      mutationFn: functions.cancelExport,
      onSuccess: (data, variables) => {
        queryClient.setQueryData(keys.detail(data.id), data);
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables);
      }
    });
  }
};

export const exports = hooks;
