import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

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
  UpdateDentistRequest,
  UpdateDentistResponse
} from './types';

export const dentists = {
  useGetDentists: (
    params?: GetDentistsQueryParams,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getDentistsFn>>, Error>
  ) => {
    return useQuery({
      queryKey: dentistsKeys.list(params),
      queryFn: () => getDentistsFn(params),
      ...options
    });
  },

  useGetDentistsSummary: (
    params?: GetDentistsSummaryQueryParams,
    options?: UseQueryOptions<
      Awaited<ReturnType<typeof getDentistsSummaryFn>>,
      Error
    >
  ) => {
    return useQuery({
      queryKey: dentistsKeys.summary(params),
      queryFn: () => getDentistsSummaryFn(params),
      ...options
    });
  },

  useGetDentist: (
    dentistId: string,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getDentistFn>>, Error>
  ) => {
    return useQuery({
      queryKey: dentistsKeys.detail(dentistId),
      queryFn: () => getDentistFn(dentistId),
      enabled: !!dentistId,
      ...options
    });
  },

  useGetDentistSchedule: (
    dentistId: string,
    params?: GetDentistScheduleQueryParams,
    options?: UseQueryOptions<
      Awaited<ReturnType<typeof getDentistScheduleFn>>,
      Error
    >
  ) => {
    return useQuery({
      queryKey: dentistsKeys.schedule(dentistId, params),
      queryFn: () => getDentistScheduleFn(dentistId, params),
      enabled: !!dentistId,
      ...options
    });
  },

  useCreateDentist: (
    options?: UseMutationOptions<
      CreateDentistResponse,
      Error,
      CreateDentistRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: dentistsKeys.create,
      mutationFn: createDentistFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: dentistsKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateDentist: (
    options?: UseMutationOptions<
      UpdateDentistResponse,
      Error,
      { dentistId: string; body: UpdateDentistRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: dentistsKeys.update,
      mutationFn: ({ dentistId, body }) => updateDentistFn(dentistId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: dentistsKeys.all });
        queryClient.invalidateQueries({
          queryKey: dentistsKeys.detail(variables.dentistId)
        });
        queryClient.invalidateQueries({ queryKey: dentistsKeys.summaries() });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteDentist: (options?: UseMutationOptions<void, Error, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: dentistsKeys.delete,
      mutationFn: async (dentistId: string) => {
        await deleteDentistFn(dentistId);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: dentistsKeys.all });
        queryClient.removeQueries({ queryKey: dentistsKeys.detail(variables) });
        queryClient.invalidateQueries({ queryKey: dentistsKeys.summaries() });
        queryClient.invalidateQueries({ queryKey: dentistsKeys.schedules() });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  }
};


