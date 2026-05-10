import { api as convexApi } from '@/lib/convex/api';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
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
import { useQuery } from '@tanstack/react-query';

const EMPTY_MEDICINES: MedicineListItem[] = [];
const EMPTY_MEDICATION_SUGGESTIONS: MedicationSuggestion[] = [];

function useActiveClinic() {
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const activeClinic = activeClinicQuery.data;

  return {
    activeClinic,
    activeClinicId: activeClinic?.id ?? null,
    isLoading: activeClinicQuery.isPending
  };
}

export const hooks = {
  useGetMedicine: (medicineId: string, options?: MedicinesQueryOptions) => {
    const isEnabled = !!medicineId && (options?.enabled ?? true);
    const query = useQuery({
      ...medicineQueries.detail(medicineId, isEnabled)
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
      )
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
      )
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
    const createMedicine = useConvexMutation(convexApi.medicines.create);

    return useConvexMutationRequest({
      mutation: (body: CreateMedicineRequest) => createMedicine(body),
      ...options
    });
  },

  useUpdateMedicine: (
    options?: MutationCallbacks<
      UpdateMedicineResponse,
      { medicineId: string; body: UpdateMedicineRequest },
      void
    >
  ) => {
    const updateMedicine = useConvexMutation(convexApi.medicines.update);

    return useConvexMutationRequest({
      mutation: ({ medicineId, body }) =>
        updateMedicine({
          medicineId,
          ...body
        }),
      ...options
    });
  },

  useDeleteMedicine: (
    options?: MutationCallbacks<DeleteMedicineResponse, string, void>
  ) => {
    const deleteMedicine = useConvexMutation(convexApi.medicines.remove);

    return useConvexMutationRequest({
      mutation: (medicineId: string) => deleteMedicine({ medicineId }),
      ...options
    });
  }
};

export const medicines = hooks;
