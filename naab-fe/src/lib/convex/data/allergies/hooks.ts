import { api as convexApi } from '@/lib/convex/api';
import {
  applyOptimisticAllergyDelete,
  applyOptimisticAllergyUpdate,
  replaceOptimisticAllergyDelete,
  replaceOptimisticAllergyUpdate,
  syncAllergyToCache
} from '@/lib/convex/data/allergies/optimistics';
import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import type {
  AllergiesQueryOptions,
  CreateAllergyRequest,
  CreateAllergyResponse,
  DeleteAllergyResponse,
  GetAllergiesQueryParams,
  SetPatientAllergiesRequest,
  SetPatientAllergiesResponse,
  UpdateAllergyRequest,
  UpdateAllergyResponse
} from '@/lib/convex/data/allergies/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticPatientAllergiesUpdate,
  syncPatientAllergiesToCache
} from '@/lib/convex/data/patients/optimistics';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export const hooks = {
  useGetAllergy: (allergyId: string, options?: AllergiesQueryOptions) => {
    const isEnabled = !!allergyId && (options?.enabled ?? true);
    const query = useQuery({
      ...allergyQueries.detail(allergyId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetAllergies: (
    params?: GetAllergiesQueryParams,
    options?: AllergiesQueryOptions
  ) => {
    const query = useQuery({
      ...allergyQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetPatientAllergies: (
    patientId: string,
    options?: AllergiesQueryOptions
  ) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...allergyQueries.patient({ patientId }, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useCreateAllergy: (
    options?: MutationCallbacks<
      CreateAllergyResponse,
      CreateAllergyRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const createAllergy = useConvexMutation(convexApi.allergies.create);

    return useConvexMutationRequest({
      mutation: async (body: CreateAllergyRequest) => {
        const data = await createAllergy(body);
        syncAllergyToCache(queryClient, data);

        return data;
      },
      ...options
    });
  },

  useUpdateAllergy: (
    options?: MutationCallbacks<
      UpdateAllergyResponse,
      { allergyId: string; body: UpdateAllergyRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateAllergy = useConvexMutation(convexApi.allergies.update);

    return useConvexMutationRequest({
      mutation: async ({ allergyId, body }) => {
        const optimisticAllergy = applyOptimisticAllergyUpdate(
          queryClient,
          allergyId,
          body
        );

        try {
          const data = await updateAllergy({
            allergyId,
            ...body
          });
          replaceOptimisticAllergyUpdate(queryClient, optimisticAllergy, data);

          return data;
        } catch (error) {
          optimisticAllergy.rollback();

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteAllergy: (
    options?: MutationCallbacks<DeleteAllergyResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deleteAllergy = useConvexMutation(convexApi.allergies.remove);

    return useConvexMutationRequest({
      mutation: async (allergyId: string) => {
        const optimisticDelete = applyOptimisticAllergyDelete(
          queryClient,
          allergyId
        );

        try {
          const data = await deleteAllergy({ allergyId });
          replaceOptimisticAllergyDelete(queryClient, data.allergyId);

          return data;
        } catch (error) {
          optimisticDelete.rollback();

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useSetPatientAllergies: (
    options?: MutationCallbacks<
      SetPatientAllergiesResponse,
      { patientId: string; body: SetPatientAllergiesRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const setPatientAllergies = useConvexMutation(
      convexApi.patientAllergies.setForPatient
    );

    return useConvexMutationRequest({
      mutation: async ({ patientId, body }) => {
        const rollbackOptimisticUpdate = applyOptimisticPatientAllergiesUpdate(
          queryClient,
          patientId,
          body
        );

        try {
          return await setPatientAllergies({
            patientId,
            ...body
          });
        } catch (error) {
          rollbackOptimisticUpdate?.();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncPatientAllergiesToCache(
          queryClient,
          variables.patientId,
          data.data
        );
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
