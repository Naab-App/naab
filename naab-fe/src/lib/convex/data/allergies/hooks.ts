import { api as convexApi } from '@/lib/convex/api';
import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import type {
  AllergiesQueryOptions,
  AssignPatientAllergyRequest,
  AssignPatientAllergyResponse,
  CreateAllergyRequest,
  CreateAllergyResponse,
  DeleteAllergyResponse,
  GetAllergiesQueryParams,
  SetPatientAllergiesRequest,
  SetPatientAllergiesResponse,
  UnassignPatientAllergyRequest,
  UnassignPatientAllergyResponse,
  UpdateAllergyRequest,
  UpdateAllergyResponse
} from '@/lib/convex/data/allergies/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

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
    const createAllergy = useConvexMutation(convexApi.allergies.create);

    return useConvexMutationRequest({
      mutation: (body: CreateAllergyRequest) => createAllergy(body),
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
    const updateAllergy = useConvexMutation(convexApi.allergies.update);

    return useConvexMutationRequest({
      mutation: ({ allergyId, body }) =>
        updateAllergy({
          allergyId,
          ...body
        }),
      ...options
    });
  },

  useDeleteAllergy: (
    options?: MutationCallbacks<DeleteAllergyResponse, string, void>
  ) => {
    const deleteAllergy = useConvexMutation(convexApi.allergies.remove);

    return useConvexMutationRequest({
      mutation: (allergyId: string) => deleteAllergy({ allergyId }),
      ...options
    });
  },

  useAssignPatientAllergy: (
    options?: MutationCallbacks<
      AssignPatientAllergyResponse,
      AssignPatientAllergyRequest,
      void
    >
  ) => {
    const assignPatientAllergy = useConvexMutation(
      convexApi.patientAllergies.assign
    );

    return useConvexMutationRequest({
      mutation: (body: AssignPatientAllergyRequest) =>
        assignPatientAllergy(body),
      ...options
    });
  },

  useSetPatientAllergies: (
    options?: MutationCallbacks<
      SetPatientAllergiesResponse,
      { patientId: string; body: SetPatientAllergiesRequest },
      void
    >
  ) => {
    const setPatientAllergies = useConvexMutation(
      convexApi.patientAllergies.setForPatient
    );

    return useConvexMutationRequest({
      mutation: ({ patientId, body }) =>
        setPatientAllergies({
          patientId,
          ...body
        }),
      ...options
    });
  },

  useUnassignPatientAllergy: (
    options?: MutationCallbacks<
      UnassignPatientAllergyResponse,
      UnassignPatientAllergyRequest,
      void
    >
  ) => {
    const unassignPatientAllergy = useConvexMutation(
      convexApi.patientAllergies.unassign
    );

    return useConvexMutationRequest({
      mutation: (body: UnassignPatientAllergyRequest) =>
        unassignPatientAllergy(body),
      ...options
    });
  }
};

export const allergies = hooks;
