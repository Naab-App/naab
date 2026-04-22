import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@/lib/react-query-compat';
import type { MutationCallbacks } from '../common/types';
import {
  type CommissionChangeOptimisticContext,
  optimisticallyRecalculateOutstandingForCommissionChange,
  restoreCommissionChangeOptimisticContext
} from '../dashboard/cache-utils';
import {
  invalidateMyPermissions,
  optimisticallyUpdateMyCommissionRate
} from '../permissions/cache-utils';
import { optimisticallyUpdateDentistCommission } from '../treasury/cache-utils';
import {
  type DentistOptimisticContext,
  type PromoteMemberOptimisticContext,
  invalidateDentistTreasurySummary,
  onErrorDentist,
  onErrorPromoteMember,
  onMutateCreateDentist,
  onMutateDeleteDentist,
  onMutatePromoteMember,
  onMutateUpdateDentist,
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
} from './types';

export interface MyDentistContext {
  myDentistId: string | null;
  organizationId: string | null;
  userId: string | null;
  currentCommissionRate: number;
}

interface UpdateDentistOptimisticContext extends DentistOptimisticContext {
  commissionChangeContext?: CommissionChangeOptimisticContext;
}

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
      DentistOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createDentist,
      onMutate: async (newDentist) => {
        const context = await onMutateCreateDentist(queryClient, newDentist);
        await options?.onMutate?.(newDentist);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorDentist(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        if (context?.tempId) {
          setDentistCreatedFromResponse?.(queryClient, context.tempId, data);
        }
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdateDentist: (
    options?: MutationCallbacks<
      UpdateDentistResponse,
      { dentistId: string; body: UpdateDentistRequest },
      UpdateDentistOptimisticContext
    >,
    myDentistContext?: MyDentistContext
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
      onMutate: async (variables: Variables) => {
        const context: UpdateDentistOptimisticContext =
          await onMutateUpdateDentist(
            queryClient,
            variables.dentistId,
            variables.body
          );

        if (variables.body.commissionRate !== undefined) {
          optimisticallyUpdateDentistCommission(
            queryClient,
            variables.dentistId,
            variables.body.commissionRate
          );

          const isMyDentist =
            myDentistContext?.myDentistId &&
            myDentistContext.myDentistId === variables.dentistId;

          if (isMyDentist) {
            optimisticallyUpdateMyCommissionRate(
              queryClient,
              myDentistContext.organizationId,
              myDentistContext.userId,
              variables.body.commissionRate
            );

            const commissionChangeContext =
              await optimisticallyRecalculateOutstandingForCommissionChange(
                queryClient,
                myDentistContext.currentCommissionRate,
                variables.body.commissionRate
              );
            context.commissionChangeContext = commissionChangeContext;
          }
        }
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorDentist(queryClient, variables.dentistId, context);
        if (variables.body.commissionRate !== undefined) {
          invalidateDentistTreasurySummary(queryClient);

          const isMyDentist =
            myDentistContext?.myDentistId &&
            myDentistContext.myDentistId === variables.dentistId;

          if (isMyDentist) {
            invalidateMyPermissions(
              queryClient,
              myDentistContext.organizationId,
              myDentistContext.userId
            );
            restoreCommissionChangeOptimisticContext(
              queryClient,
              context?.commissionChangeContext
            );
          }
        }
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setDentistFromResponse?.(queryClient, variables.dentistId, data);
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeleteDentist: (
    options?: MutationCallbacks<void, string, DentistOptimisticContext>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: async (dentistId: string) => {
        await functions.deleteDentist(dentistId);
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
        queryClient.removeQueries({ queryKey: keys.detail(dentistId) });
        options?.onSettled?.(data, error, dentistId, context);
      },
      onSuccess: (data, dentistId, context) => {
        options?.onSuccess?.(data, dentistId, context);
      }
    });
  },

  useRestoreDentist: (
    options?: MutationCallbacks<
      RestoreDentistResponse,
      string,
      DentistOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.restore,
      mutationFn: (dentistId: string) => functions.restoreDentist(dentistId),
      onMutate: async (dentistId) => {
        await options?.onMutate?.(dentistId);

        return undefined;
      },
      onError: (error, dentistId, context) => {
        options?.onError?.(error, dentistId, context);
      },
      onSettled: (data, error, dentistId, context) => {
        onSettledDentist(queryClient, dentistId);
        options?.onSettled?.(data, error, dentistId, context);
      },
      onSuccess: (data, dentistId, context) => {
        options?.onSuccess?.(data, dentistId, context);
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
      PromoteMemberOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      PromoteMemberResponse,
      Error,
      PromoteMemberConvexVariables,
      PromoteMemberOptimisticContext
    >({
      mutationKey: keys.promote,
      mutationFn: functions.promoteMember,
      onMutate: async (variables) => {
        const context = await onMutatePromoteMember(
          queryClient,
          variables.memberId
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledDentist(queryClient);
        queryClient.invalidateQueries({
          queryKey: keys.eligibleMembers()
        });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorPromoteMember(queryClient, context);
        options?.onError?.(error, variables, context);
      }
    });
  }
};

export const dentists = hooks;
