import { api as convexApi } from '@/lib/convex/api';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import {
  applyOptimisticMedicineCreate,
  applyOptimisticMedicineDelete,
  applyOptimisticMedicineUpdate,
  replaceOptimisticMedicineCreate,
  replaceOptimisticMedicineDelete,
  replaceOptimisticMedicineUpdate
} from '@/lib/convex/data/medicines/optimistics';
import { queries as medicineQueries } from '@/lib/convex/data/medicines/queries';
import type {
  CreateMedicineRequest,
  CreateMedicineResponse,
  DeleteMedicineResponse,
  GetMedicationSuggestionsQueryParams,
  GetMedicinesQueryParams,
  MedicationSuggestion,
  MedicineListItem,
  MedicinesQueryOptions,
  UpdateMedicineRequest,
  UpdateMedicineResponse
} from '@/lib/convex/data/medicines/types';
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

const EMPTY_MEDICINES: MedicineListItem[] = [];
const EMPTY_MEDICATION_SUGGESTIONS: MedicationSuggestion[] = [];
const MEDICINE_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.medicines.list),
  getFunctionName(convexApi.medicines.listSuggestions),
  getFunctionName(convexApi.medicines.get)
]);

function invalidateMedicineConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    MEDICINE_CONVEX_QUERY_NAMES
  );
}

function refreshMedicineQueriesInBackground(queryClient: QueryClient) {
  void invalidateMedicineConvexQueries(queryClient);
}

function useActiveClinic() {
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const activeClinic = activeClinicQuery.data;

  return {
    activeClinic,
    activeClinicId: activeClinic?.id ?? null,
    isLoading: activeClinicQuery.isPending
  };
}

const hooks = {
  useGetMedicine: (medicineId: string, options?: MedicinesQueryOptions) => {
    const isEnabled = !!medicineId && (options?.enabled ?? true);
    const query = useQuery({
      ...medicineQueries.detail(medicineId, isEnabled),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetMedicines: (
    params?: GetMedicinesQueryParams,
    options?: MedicinesQueryOptions
  ) => {
    const activeClinic = useActiveClinic();
    const isEnabled =
      !!activeClinic.activeClinicId && (options?.enabled ?? true);
    const query = useQuery({
      ...medicineQueries.list(
        activeClinic.activeClinicId
          ? {
              ...params,
              clinicId: activeClinic.activeClinicId
            }
          : undefined,
        isEnabled
      ),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      activeClinicId: activeClinic.activeClinicId,
      medicines: query.data?.data ?? EMPTY_MEDICINES,
      isPending: isEnabled && query.isPending,
      isLoading: activeClinic.isLoading || (isEnabled && query.isPending)
    };
  },

  useGetMedicationSuggestions: (
    params?: GetMedicationSuggestionsQueryParams,
    options?: MedicinesQueryOptions
  ) => {
    const activeClinic = useActiveClinic();
    const isEnabled =
      !!activeClinic.activeClinicId && (options?.enabled ?? true);
    const query = useQuery({
      ...medicineQueries.suggestions(
        activeClinic.activeClinicId
          ? {
              ...params,
              clinicId: activeClinic.activeClinicId
            }
          : undefined,
        isEnabled
      ),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      activeClinicId: activeClinic.activeClinicId,
      suggestions: query.data?.data ?? EMPTY_MEDICATION_SUGGESTIONS,
      isPending: isEnabled && query.isPending,
      isLoading: activeClinic.isLoading || (isEnabled && query.isPending)
    };
  },

  useCreateMedicine: (
    options?: MutationCallbacks<
      CreateMedicineResponse,
      CreateMedicineRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const activeClinic = useActiveClinic();
    const createMedicine = useConvexMutation(convexApi.medicines.create);

    return useConvexMutationRequest({
      mutation: async (body: CreateMedicineRequest) => {
        const optimisticMedicine = applyOptimisticMedicineCreate(
          queryClient,
          body,
          activeClinic.activeClinicId
        );

        try {
          const data = await createMedicine(body);
          replaceOptimisticMedicineCreate(
            queryClient,
            optimisticMedicine,
            data
          );

          return data;
        } catch (error) {
          optimisticMedicine.rollback();
          refreshMedicineQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateMedicine: (
    options?: MutationCallbacks<
      UpdateMedicineResponse,
      { medicineId: string; body: UpdateMedicineRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateMedicine = useConvexMutation(convexApi.medicines.update);

    return useConvexMutationRequest({
      mutation: async ({ medicineId, body }) => {
        const optimisticMedicine = applyOptimisticMedicineUpdate(
          queryClient,
          medicineId,
          body
        );

        try {
          const data = await updateMedicine({
            medicineId,
            ...body
          });
          replaceOptimisticMedicineUpdate(
            queryClient,
            optimisticMedicine,
            data
          );

          return data;
        } catch (error) {
          optimisticMedicine.rollback();
          refreshMedicineQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteMedicine: (
    options?: MutationCallbacks<DeleteMedicineResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deleteMedicine = useConvexMutation(convexApi.medicines.remove);

    return useConvexMutationRequest({
      mutation: async (medicineId: string) => {
        const optimisticDelete = applyOptimisticMedicineDelete(
          queryClient,
          medicineId
        );

        try {
          const data = await deleteMedicine({ medicineId });
          replaceOptimisticMedicineDelete(queryClient, data.medicineId);

          return data;
        } catch (error) {
          optimisticDelete.rollback();
          refreshMedicineQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const medicines = hooks;
