import { useMutation } from '@/lib/convex/mutation-state';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import type { UnbrandConvexIds } from '@/lib/convex/unbrand-convex-ids';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { functions } from '@/lib/convex/data/requests/prescriptions';
import type {
  CreatePrescriptionRequest,
  GetPrescriptionsFilters,
  PrescriptionListResponse,
  PrescriptionResponse,
  PrescriptionsQueryOptions,
  UpdatePrescriptionRequest
} from '@/lib/convex/api';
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
    options?: PrescriptionsQueryOptions<PrescriptionListResponse>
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
    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      normalized !== undefined
        ? normalized
        : shouldUsePlaceholder && queryArgs !== 'skip'
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getPrescriptions(filters.patientId)
      })
    };
  },

  useGetPrescription: (
    prescriptionId: string,
    options?: PrescriptionsQueryOptions<PrescriptionResponse>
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
    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as PrescriptionResponse)
        : shouldUsePlaceholder && queryArgs !== 'skip'
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getPrescription(prescriptionId)
      })
    };
  },

  useCreatePrescription: (
    callbacks?: MutationCallbacks<
      PrescriptionResponse,
      CreatePrescriptionRequest
    >
  ) => {
    return useMutation({
      mutationFn: (body: CreatePrescriptionRequest) =>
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
    return useMutation({
      mutationFn: ({ prescriptionId, body }: UpdatePrescriptionVariables) =>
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
    return useMutation({
      mutationFn: (prescriptionId: string) =>
        functions.deletePrescription(prescriptionId),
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
