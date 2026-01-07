import { type UseMutationOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  onErrorDentist,
  onMutateCreateDentist,
  onMutateDeleteDentist,
  onMutateUpdateDentist,
  onSettledDentist,
  type DentistOptimisticContext
} from './cache-utils';
import { dentistsKeys } from './keys';
import {
  createDentistFn,
  deleteDentistFn,
  getDentistFn,
  getDentistsFn,
  getDentistsSummaryFn,
  getDentistScheduleFn,
  updateDentistFn
} from './requests';
import type {
  CreateDentistRequest,
  CreateDentistResponse,
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams,
  DentistsQueryOptions,
  UpdateDentistRequest,
  UpdateDentistResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

export const dentists = {
  useGetDentists: (
    params?: GetDentistsQueryParams,
    options?: DentistsQueryOptions<Awaited<ReturnType<typeof getDentistsFn>>>
  ) => {
    return useQuery({
      queryKey: dentistsKeys.list(params),
      queryFn: () => getDentistsFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetDentistsSummary: (
    params?: GetDentistsSummaryQueryParams,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof getDentistsSummaryFn>>
    >
  ) => {
    return useQuery({
      queryKey: dentistsKeys.summary(params),
      queryFn: () => getDentistsSummaryFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetDentist: (
    dentistId: string,
    options?: DentistsQueryOptions<Awaited<ReturnType<typeof getDentistFn>>>
  ) => {
    return useQuery({
      queryKey: dentistsKeys.detail(dentistId),
      queryFn: () => getDentistFn(dentistId),
      enabled: !!dentistId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetDentistSchedule: (
    dentistId: string,
    params?: GetDentistScheduleQueryParams,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof getDentistScheduleFn>>
    >
  ) => {
    return useQuery({
      queryKey: dentistsKeys.schedule(dentistId, params),
      queryFn: () => getDentistScheduleFn(dentistId, params),
      enabled: !!dentistId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreateDentist: (
    options?: UseMutationOptions<
      CreateDentistResponse,
      Error,
      CreateDentistRequest,
      DentistOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: dentistsKeys.create,
      mutationFn: createDentistFn,
      onMutate: async (newDentist, mutationCtx) => {
        const context = await onMutateCreateDentist(queryClient, newDentist);
        await options?.onMutate?.(newDentist, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorDentist(queryClient, undefined, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledDentist(queryClient);
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useUpdateDentist: (
    options?: UseMutationOptions<
      UpdateDentistResponse,
      Error,
      { dentistId: string; body: UpdateDentistRequest },
      DentistOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    type Variables = { dentistId: string; body: UpdateDentistRequest };
    
    return useMutation({
      mutationKey: dentistsKeys.update,
      mutationFn: ({ dentistId, body }: Variables) => updateDentistFn(dentistId, body),
      onMutate: async (variables: Variables, mutationCtx) => {
        const context = await onMutateUpdateDentist(
          queryClient,
          variables.dentistId,
          variables.body
        );
        await options?.onMutate?.(variables, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorDentist(queryClient, variables.dentistId, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledDentist(queryClient, variables.dentistId);
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useDeleteDentist: (
    options?: UseMutationOptions<void, Error, string, DentistOptimisticContext>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: dentistsKeys.delete,
      mutationFn: async (dentistId: string) => {
        await deleteDentistFn(dentistId);
      },
      onMutate: async (dentistId, mutationCtx) => {
        const context = await onMutateDeleteDentist(queryClient, dentistId);
        await options?.onMutate?.(dentistId, mutationCtx);
        return context;
      },
      onError: (error, dentistId, context, mutationCtx) => {
        onErrorDentist(queryClient, dentistId, context);
        options?.onError?.(error, dentistId, context, mutationCtx);
      },
      onSettled: (data, error, dentistId, context, mutationCtx) => {
        onSettledDentist(queryClient, dentistId);
        queryClient.removeQueries({ queryKey: dentistsKeys.detail(dentistId) });
        options?.onSettled?.(data, error, dentistId, context, mutationCtx);
      },
      onSuccess: (data, dentistId, context, mutationCtx) => {
        options?.onSuccess?.(data, dentistId, context, mutationCtx);
      }
    });
  }
};
