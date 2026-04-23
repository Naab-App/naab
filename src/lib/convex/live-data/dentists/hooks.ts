import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@/lib/convex/live-state';

import type { MutationCallbacks } from '../common/types';
import {
  invalidateDentistTreasurySummary,
  onSettledDentist,
  setDentistCreatedFromResponse,
  setDentistFromResponse
} from './cache-utils';

import { keys } from './keys';
import { functions } from './requests';
import type { PromoteMemberConvexVariables } from './requests';
import type {
  CreateDentistRequest,
  CreateDentistResponse,
  DentistsQueryOptions,
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams,
  PromoteMemberResponse,
  RestoreDentistResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from '../common/api-types';

export const hooks = {
  useGetDentists: (
    params?: GetDentistsQueryParams,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getDentists>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getDentists(params),
      ...options
    });
  },

  useGetDentistsSummary: (
    params?: GetDentistsSummaryQueryParams,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getDentistsSummary>>
    >
  ) => {
    return useQuery({
      queryKey: keys.summary(params),
      queryFn: () => functions.getDentistsSummary(params),
      ...options
    });
  },

  useInfiniteDentistsSummary: (
    search: string,
    options?: { enabled?: boolean }
  ) => {
    return useInfiniteQuery<
      Awaited<ReturnType<typeof functions.getDentistsSummary>>,
      number
    >({
      queryKey: keys.infiniteSummary(search),
      queryFn: ({ pageParam }) =>
        functions.getDentistsSummary({ search, page: pageParam, limit: 10 }),
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
      enabled: options?.enabled ?? search.length >= 3
    });
  },

  useGetDentist: (
    dentistId: string,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getDentist>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(dentistId),
      queryFn: () => functions.getDentist(dentistId),
      enabled: !!dentistId,
      ...options
    });
  },

  useGetDentistSchedule: (
    dentistId: string,
    params?: GetDentistScheduleQueryParams,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getDentistSchedule>>
    >
  ) => {
    return useQuery({
      queryKey: keys.schedule(dentistId, params),
      queryFn: () => functions.getDentistSchedule(dentistId, params),
      enabled: !!dentistId,
      ...options
    });
  },

  useCreateDentist: (
    options?: MutationCallbacks<
      CreateDentistResponse,
      CreateDentistRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createDentist,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledDentist(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        setDentistCreatedFromResponse(queryClient, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useUpdateDentist: (
    options?: MutationCallbacks<
      UpdateDentistResponse,
      { dentistId: string; body: UpdateDentistRequest },
      void
    >,
    _myDentistContext?: unknown
  ) => {
    const queryClient = useQueryClient();
    interface Variables {
      dentistId: string;
      body: UpdateDentistRequest;
    }

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ dentistId, body }: Variables) =>
        functions.updateDentist(dentistId, body),
      onError: (error, variables) => {
        if (variables.body.commissionRate !== undefined) {
          invalidateDentistTreasurySummary(queryClient);
        }
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledDentist(queryClient, variables.dentistId);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        setDentistFromResponse(queryClient, variables.dentistId, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useDeleteDentist: (options?: MutationCallbacks<void, string, void>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: async (dentistId: string) => {
        await functions.deleteDentist(dentistId);
      },
      onError: (error, dentistId) => {
        options?.onError?.(error, dentistId, undefined);
      },
      onSettled: (data, error, dentistId) => {
        onSettledDentist(queryClient, dentistId);
        queryClient.removeQueries({ queryKey: keys.detail(dentistId) });
        options?.onSettled?.(data, error, dentistId, undefined);
      },
      onSuccess: (data, dentistId) => {
        options?.onSuccess?.(data, dentistId, undefined);
      }
    });
  },

  useRestoreDentist: (
    options?: MutationCallbacks<RestoreDentistResponse, string, void>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.restore,
      mutationFn: (dentistId: string) => functions.restoreDentist(dentistId),
      onError: (error, dentistId) => {
        options?.onError?.(error, dentistId, undefined);
      },
      onSettled: (data, error, dentistId) => {
        onSettledDentist(queryClient, dentistId);
        options?.onSettled?.(data, error, dentistId, undefined);
      },
      onSuccess: (data, dentistId) => {
        options?.onSuccess?.(data, dentistId, undefined);
      }
    });
  },

  useGetEligibleMembers: (
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getEligibleMembers>>
    >
  ) => {
    return useQuery({
      queryKey: keys.eligibleMembers(),
      queryFn: () => functions.getEligibleMembers(),
      ...options
    });
  },

  usePromoteMember: (
    options?: MutationCallbacks<
      PromoteMemberResponse,
      PromoteMemberConvexVariables,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      PromoteMemberResponse,
      Error,
      PromoteMemberConvexVariables,
      void
    >({
      mutationKey: keys.promote,
      mutationFn: functions.promoteMember,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledDentist(queryClient);
        void queryClient.invalidateQueries({
          queryKey: keys.eligibleMembers()
        });
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  }
};

export const dentists = hooks;
