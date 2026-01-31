import { treatmentPlansKeys } from '@/api/treatment-plans/keys';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  type DentistOptimisticContext,
  onErrorDentist,
  onMutateCreateDentist,
  onMutateDeleteDentist,
  onMutateUpdateDentist,
  onSettledDentist
} from './cache-utils';
import { dentistsKeys } from './keys';
import {
  createDentistFn,
  deleteDentistFn,
  getDentistFn,
  getDentistScheduleFn,
  getDentistsFn,
  getDentistsSummaryFn,
  getEligibleMembersFn,
  promoteMemberFn,
  updateDentistFn
} from './requests';
import type {
  CreateDentistRequest,
  CreateDentistResponse,
  DentistsQueryOptions,
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams,
  PromoteMemberRequest,
  PromoteMemberResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from './types';

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (
    error: Error,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

export const dentists = {
  useGetDentists: (
    params?: GetDentistsQueryParams,
    options?: DentistsQueryOptions<Awaited<ReturnType<typeof getDentistsFn>>>
  ) => {
    return useQuery({
      queryKey: dentistsKeys.list(params),
      queryFn: () => getDentistsFn(params),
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
      ...options
    });
  },

  useInfiniteDentistsSummary: (
    search: string,
    options?: { enabled?: boolean }
  ) => {
    return useInfiniteQuery({
      queryKey: dentistsKeys.infiniteSummary(search),
      queryFn: ({ pageParam }) =>
        getDentistsSummaryFn({ search, page: pageParam, limit: 10 }),
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
      enabled: options?.enabled ?? search.length >= 3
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
      ...options
    });
  },

  useCreateDentist: (
    options?: MutationCallbacks<
      CreateDentistResponse,
      CreateDentistRequest,
      DentistOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: dentistsKeys.create,
      mutationFn: createDentistFn,
      onMutate: async (newDentist) => {
        const context = await onMutateCreateDentist(queryClient, newDentist);
        await options?.onMutate?.(newDentist);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorDentist(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledDentist(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateDentist: (
    options?: MutationCallbacks<
      UpdateDentistResponse,
      { dentistId: string; body: UpdateDentistRequest },
      DentistOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    type Variables = { dentistId: string; body: UpdateDentistRequest };
    return useMutation({
      mutationKey: dentistsKeys.update,
      mutationFn: ({ dentistId, body }: Variables) =>
        updateDentistFn(dentistId, body),
      onMutate: async (variables: Variables) => {
        const context = await onMutateUpdateDentist(
          queryClient,
          variables.dentistId,
          variables.body
        );
        await options?.onMutate?.(variables);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorDentist(queryClient, variables.dentistId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledDentist(queryClient, variables.dentistId);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteDentist: (
    options?: MutationCallbacks<void, string, DentistOptimisticContext>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: dentistsKeys.delete,
      mutationFn: async (dentistId: string) => {
        await deleteDentistFn(dentistId);
      },
      onMutate: async (dentistId) => {
        const context = await onMutateDeleteDentist(queryClient, dentistId);
        await options?.onMutate?.(dentistId);
        return context;
      },
      onError: (error, dentistId, context) => {
        onErrorDentist(queryClient, dentistId, context);
        options?.onError?.(error, dentistId, context);
      },
      onSettled: (data, error, dentistId, context) => {
        onSettledDentist(queryClient, dentistId);
        queryClient.removeQueries({ queryKey: dentistsKeys.detail(dentistId) });
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        options?.onSettled?.(data, error, dentistId, context);
      },
      onSuccess: (data, dentistId, context) => {
        options?.onSuccess?.(data, dentistId, context);
      }
    });
  },

  useGetEligibleMembers: (
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof getEligibleMembersFn>>
    >
  ) => {
    return useQuery({
      queryKey: dentistsKeys.eligibleMembers(),
      queryFn: () => getEligibleMembersFn(),
      ...options
    });
  },

  usePromoteMember: (
    options?: MutationCallbacks<
      PromoteMemberResponse,
      PromoteMemberRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: dentistsKeys.promote,
      mutationFn: promoteMemberFn,
      onSettled: (data, error, variables, context) => {
        onSettledDentist(queryClient);
        queryClient.invalidateQueries({
          queryKey: dentistsKeys.eligibleMembers()
        });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  }
};
