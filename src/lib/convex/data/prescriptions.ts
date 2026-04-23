import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type {
  CreatePrescriptionRequest,
  GetPrescriptionsFilters,
  PrescriptionListResponse,
  PrescriptionResponse,
  PrescriptionsQueryOptions,
  UpdatePrescriptionRequest
} from '@/lib/convex/api';
import { useAsyncRequest } from '@/lib/convex/async-request';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import {
  useMutation as useConvexMutation,
  useQuery as useConvexQuery
} from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { functions } from '@/lib/convex/data/requests/prescriptions';
import type { UnbrandConvexIds } from '@/lib/convex/unbrand-convex-ids';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useConvexMutationRequest } from '@/lib/convex/use-convex-mutation-request';
import type { FunctionArgs } from 'convex/server';

interface UpdatePrescriptionVariables {
  prescriptionId: string;
  body: UpdatePrescriptionRequest;
}

function normalizeListResponse(
  list: PrescriptionResponse[] | undefined
): PrescriptionListResponse | undefined {
  if (list === undefined) {
    return undefined;
  }

  return { data: list };
}

export const hooks = {
  useGetPrescriptions: (
    filters: UnbrandConvexIds<GetPrescriptionsFilters>,
    options?: PrescriptionsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<PrescriptionListResponse | undefined>(
      undefined
    );
    const enabled = (options?.enabled ?? true) && Boolean(filters.patientId);
    const queryArgs = useMemo(() => {
      if (!enabled || convexAuthedQuerySkip || !filters.patientId) {
        return 'skip' as const;
      }

      return castConvexArgs<
        FunctionArgs<typeof convexApi.prescriptions.listDetailedForPatient>
      >({ patientId: filters.patientId });
    }, [convexAuthedQuerySkip, enabled, filters.patientId]);
    const query = useConvexQuery(
      convexApi.prescriptions.listDetailedForPatient,
      queryArgs
    );

    const list = query as PrescriptionResponse[] | undefined;
    const normalized = normalizeListResponse(list);
    if (normalized !== undefined) {
      previousDataRef.current = normalized;
    }
    const showLastWhileRevalidating = options?.staleWhileRevalidate === true;
    const data =
      normalized !== undefined
        ? normalized
        : showLastWhileRevalidating && queryArgs !== 'skip'
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      isLoading
    };
  },

  useGetPrescription: (
    prescriptionId: string,
    options?: PrescriptionsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<PrescriptionResponse | undefined>(undefined);
    const enabled = (options?.enabled ?? true) && Boolean(prescriptionId);
    const queryArgs = useMemo(() => {
      if (!enabled || convexAuthedQuerySkip || !prescriptionId) {
        return 'skip' as const;
      }

      return { prescriptionId: prescriptionId as never };
    }, [convexAuthedQuerySkip, enabled, prescriptionId]);
    const query = useConvexQuery(convexApi.prescriptions.get, queryArgs);
    if (query !== undefined) {
      previousDataRef.current = query as PrescriptionResponse;
    }
    const showLastWhileRevalidating = options?.staleWhileRevalidate === true;
    const data =
      query !== undefined
        ? (query as PrescriptionResponse)
        : showLastWhileRevalidating && queryArgs !== 'skip'
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      isLoading
    };
  },

  useCreatePrescription: (
    callbacks?: MutationCallbacks<
      PrescriptionResponse,
      CreatePrescriptionRequest
    >
  ) => {
    return useAsyncRequest({
      request: (body: CreatePrescriptionRequest) =>
        functions.createPrescription(body),
      onError: (error, variables, context) => {
        callbacks?.onError?.(error, variables, context);
      },
      onSettled: (d, e, v, c) => {
        callbacks?.onSettled?.(d, e, v, c);
      },
      onSuccess: (data, variables, context) => {
        callbacks?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdatePrescription: (
    callbacks?: MutationCallbacks<
      PrescriptionResponse,
      UpdatePrescriptionVariables
    >
  ) => {
    return useAsyncRequest({
      request: ({ prescriptionId, body }: UpdatePrescriptionVariables) =>
        functions.updatePrescription(prescriptionId, body),
      onError: (error, variables, context) => {
        callbacks?.onError?.(error, variables, context);
      },
      onSettled: (d, e, v, c) => {
        callbacks?.onSettled?.(d, e, v, c);
      },
      onSuccess: (data, variables, context) => {
        callbacks?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeletePrescription: (
    callbacks?: MutationCallbacks<{ success: true }, string>
  ) => {
    const deletePrescription = useConvexMutation(
      convexApi.prescriptions.remove
    );

    return useConvexMutationRequest({
      mutation: async (prescriptionId: string) => {
        await deletePrescription({ prescriptionId: prescriptionId as never });

        return { success: true as const };
      },
      onError: (error, prescriptionId, context) => {
        callbacks?.onError?.(error, prescriptionId, context);
      },
      onSettled: (d, e, v, c) => {
        callbacks?.onSettled?.(d, e, v, c);
      },
      onSuccess: (data, prescriptionId, context) => {
        callbacks?.onSuccess?.(data, prescriptionId, context);
      }
    });
  }
};
