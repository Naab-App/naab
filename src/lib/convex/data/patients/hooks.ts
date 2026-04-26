import { api as convexApi } from '@/lib/convex/api';
import { useMutation as useConvexMutation } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type {
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  PatientsQueryOptions,
  RegenerateLinkResponse,
  RestorePatientResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from '@/lib/convex/data/patients/types';
import { useConvexMutationRequest } from '@/lib/convex/use-convex-mutation-request';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetPatient: (patientId: string, options?: PatientsQueryOptions) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientQueries.detail(patientId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetPatients: (
    params?: GetPatientsQueryParams,
    options?: PatientsQueryOptions
  ) => {
    const query = useQuery({
      ...patientQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetPatientsSummary: (
    params?: GetPatientsSummaryQueryParams,
    options?: PatientsQueryOptions
  ) => {
    const query = useQuery({
      ...patientQueries.summary(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetPatientDentists: (
    patientId: string,
    options?: PatientsQueryOptions
  ) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientQueries.dentists(patientId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useCreatePatient: (
    options?: MutationCallbacks<
      CreatePatientResponse,
      CreatePatientRequest,
      void
    >
  ) => {
    const createPatient = useConvexMutation(convexApi.patients.create);

    return useConvexMutationRequest({
      mutation: (body: CreatePatientRequest) => createPatient(body),
      ...options
    });
  },

  useUpdatePatient: (
    options?: MutationCallbacks<
      UpdatePatientResponse,
      { patientId: string; body: UpdatePatientRequest },
      void
    >
  ) => {
    const updatePatient = useConvexMutation(convexApi.patients.update);

    return useConvexMutationRequest({
      mutation: ({ patientId, body }) =>
        updatePatient({
          patientId,
          ...body
        }),
      ...options
    });
  },

  useDeletePatient: (options?: MutationCallbacks<void, string, void>) => {
    const deletePatient = useConvexMutation(convexApi.patients.remove);

    return useConvexMutationRequest({
      mutation: async (patientId: string) => {
        await deletePatient({ patientId });
      },
      ...options
    });
  },

  useRestorePatient: (
    options?: MutationCallbacks<RestorePatientResponse, string, void>
  ) => {
    const restorePatient = useConvexMutation(convexApi.patients.restore);

    return useConvexMutationRequest({
      mutation: (patientId: string) => restorePatient({ patientId }),
      ...options
    });
  },

  useRegenerateLink: (
    options?: MutationCallbacks<RegenerateLinkResponse, string, undefined>
  ) => {
    const regenerateLink = useConvexMutation(convexApi.patients.regenerateLink);

    return useConvexMutationRequest<
      RegenerateLinkResponse,
      Error,
      string,
      undefined
    >({
      mutation: (patientId: string) => regenerateLink({ patientId }),
      ...options
    });
  }
};

export const patients = hooks;
