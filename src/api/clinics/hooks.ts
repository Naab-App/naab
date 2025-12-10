import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { authKeys } from '../auth';
import { clinicsKeys } from './keys';
import {
  createClinicFn,
  deleteClinicFn,
  getActiveClinicFn,
  getClinicFn,
  getClinicsFn,
  switchClinicFn,
  updateClinicFn
} from './requests';
import {
  type CreateClinicRequest,
  type CreateClinicResponse,
  type GetActiveClinicResponse,
  type GetClinicsQueryParams,
  type SwitchClinicRequest,
  type SwitchClinicResponse,
  type UpdateClinicRequest,
  type UpdateClinicResponse
} from './types';

export const clinics = {
  useGetClinics: (
    params?: GetClinicsQueryParams,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getClinicsFn>>, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.list(params),
      queryFn: () => getClinicsFn(params),
      ...options
    });
  },
  useGetClinic: (
    id: string,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getClinicFn>>, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.detail(id),
      queryFn: () => getClinicFn(id),
      enabled: !!id,
      ...options
    });
  },
  useCreateClinic: (
    options?: UseMutationOptions<
      CreateClinicResponse,
      Error,
      CreateClinicRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.create,
      mutationFn: createClinicFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useUpdateClinic: (
    options?: UseMutationOptions<
      UpdateClinicResponse,
      Error,
      { id: string; body: UpdateClinicRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.update,
      mutationFn: ({ id, body }) => updateClinicFn(id, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({
          queryKey: clinicsKeys.detail(variables.id)
        });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useDeleteClinic: (options?: UseMutationOptions<void, Error, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.delete,
      mutationFn: async (id: string) => {
        await deleteClinicFn(id);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.removeQueries({ queryKey: clinicsKeys.detail(variables) });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useSwitchClinic: (
    options?: UseMutationOptions<
      SwitchClinicResponse,
      Error,
      SwitchClinicRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.switch,
      mutationFn: switchClinicFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useGetActiveClinic: (
    options?: UseQueryOptions<GetActiveClinicResponse, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.active,
      queryFn: getActiveClinicFn,
      ...options
    });
  }
};
