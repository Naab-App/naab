import { api as convexApi } from '@/lib/convex/api';
import { queries as clinicAiCreditQueries } from '@/lib/convex/data/clinic-ai-credits/queries';
import type {
  ClinicAiCreditsQueryOptions,
  ClinicAiCreditsSnapshotResponse,
  GetClinicAiCreditsAdminRequest,
  ListClinicAiUsageLedgerAdminRequest,
  SetClinicAiCreditAllowanceOverrideRequest,
  SetClinicAiCreditAllowanceOverrideResponse
} from '@/lib/convex/data/clinic-ai-credits/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/optimistics';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const CLINIC_AI_CREDIT_QUERY_NAMES = new Set([
  getFunctionName(convexApi.clinicAiCredits.adminGetClinicAiCredits),
  getFunctionName(convexApi.clinicAiCredits.adminListClinicAiUsageLedger)
]);

function refreshClinicAiCreditQueriesInBackground(queryClient: QueryClient) {
  void invalidateConvexQueriesForFunctionNames(
    queryClient,
    CLINIC_AI_CREDIT_QUERY_NAMES
  );
}

export const hooks = {
  useGetAdminClinicAiCredits: (
    params: GetClinicAiCreditsAdminRequest | undefined,
    options?: ClinicAiCreditsQueryOptions
  ) => {
    const isEnabled = !!params?.clinicId && (options?.enabled ?? true);
    const query = useQuery({
      ...clinicAiCreditQueries.adminSnapshot(params, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: ClinicAiCreditsSnapshotResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useListAdminClinicAiUsageLedger: (
    params: ListClinicAiUsageLedgerAdminRequest | undefined,
    options?: ClinicAiCreditsQueryOptions
  ) => {
    const isEnabled = !!params?.clinicId && (options?.enabled ?? true);
    const query = useQuery({
      ...clinicAiCreditQueries.adminLedger(params, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useSetAdminClinicAiCreditAllowanceOverride: (
    options?: MutationCallbacks<
      SetClinicAiCreditAllowanceOverrideResponse,
      SetClinicAiCreditAllowanceOverrideRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const setOverride = useConvexMutation(
      convexApi.clinicAiCredits.adminSetClinicAiCreditAllowanceOverride
    );

    return useConvexMutationRequest({
      mutation: (body: SetClinicAiCreditAllowanceOverrideRequest) =>
        setOverride(body),
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshClinicAiCreditQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const clinicAiCredits = hooks;
