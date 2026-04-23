import { useAsyncRequest } from '@/lib/convex/async-request';
import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import type {
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlansQueryOptions,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { functions } from '@/lib/convex/data/requests/treatment-plans';
import type { FunctionArgs } from 'convex/server';
import type { UnbrandConvexIds } from '@/lib/convex/unbrand-convex-ids';

export interface CreateTreatmentPlanMutationVariables
  extends CreateTreatmentPlanRequest {
  clientTempId?: string;
}

function useActiveClinicId() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinicId = useConvexQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    activeClinicId: activeClinicId?.id ?? null,
    isLoading: !convexAuthedQuerySkip && activeClinicId === undefined,
    shouldSkip: convexAuthedQuerySkip
  };
}

export const hooks = {
  useGetTreatmentPlans: (
    filters?: UnbrandConvexIds<GetTreatmentPlansQueryParams>,
    options?: TreatmentPlansQueryOptions
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatmentPlans>> | undefined
    >(undefined);
    const enabled = options?.enabled ?? true;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId
      ) {
        return 'skip' as const;
      }

      return castConvexArgs<
        FunctionArgs<typeof convexApi.treatmentPlans.listDetailed>
      >({
        patientId: filters?.patientId,
        search: filters?.search,
        page: filters?.page,
        limit: filters?.limit,
        sortBy: filters?.sortBy,
        sortOrder: filters?.sortOrder
      });
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      enabled,
      filters?.limit,
      filters?.page,
      filters?.patientId,
      filters?.search,
      filters?.sortBy,
      filters?.sortOrder
    ]);
    const query = useConvexQuery(
      convexApi.treatmentPlans.listDetailed,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getTreatmentPlans>
      >;
    }

    const showLastWhileRevalidating = options?.staleWhileRevalidate === true;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatmentPlans>>)
        : showLastWhileRevalidating && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinicId.isLoading ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      isLoading,
    };
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: TreatmentPlansQueryOptions
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatmentPlan>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!treatmentPlanId;
    const queryArgs = useMemo(() => {
      if (!enabled || activeClinicId.shouldSkip || !treatmentPlanId) {
        return 'skip' as const;
      }

      return castConvexArgs<
        FunctionArgs<typeof convexApi.treatmentPlans.getDetailed>
      >({ treatmentPlanId });
    }, [activeClinicId.shouldSkip, enabled, treatmentPlanId]);
    const query = useConvexQuery(
      convexApi.treatmentPlans.getDetailed,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getTreatmentPlan>
      >;
    }

    const showLastWhileRevalidating = options?.staleWhileRevalidate === true;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatmentPlan>>)
        : showLastWhileRevalidating && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinicId.isLoading ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      isLoading,
    };
  },

  useCreateTreatmentPlan: (
    options?: MutationCallbacks<
      CreateTreatmentPlanResponse,
      CreateTreatmentPlanMutationVariables,
      void
    >
  ) => {
    return useAsyncRequest<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanMutationVariables,
      void
    >({
      request: ({ clientTempId: _clientTempId, ...body }) =>
        functions.createTreatmentPlan(body),
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useUpdateTreatmentPlan: (
    options?: MutationCallbacks<
      UpdateTreatmentPlanResponse,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      void
    >
  ) => {
    return useAsyncRequest<
      UpdateTreatmentPlanResponse,
      Error,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      void
    >({
      request: ({ treatmentPlanId, body }) =>
        functions.updateTreatmentPlan(treatmentPlanId, body),
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useDeleteTreatmentPlan: (options?: MutationCallbacks<void, string, void>) => {
    return useAsyncRequest<void, Error, string, void>({
      request: async (treatmentPlanId) => {
        await functions.deleteTreatmentPlan(treatmentPlanId);
      },
      onError: (error, treatmentPlanId) => {
        options?.onError?.(error, treatmentPlanId, undefined);
      },
      onSettled: (data, error, treatmentPlanId) => {
        options?.onSettled?.(data, error, treatmentPlanId, undefined);
      },
      onSuccess: (data, treatmentPlanId) => {
        options?.onSuccess?.(data, treatmentPlanId, undefined);
      }
    });
  }
};

export const treatmentPlans = hooks;
