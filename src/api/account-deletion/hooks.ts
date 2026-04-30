import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AccountDeletionQueryOptions,
  EligibleOwnersResponse,
  InitiateAccountDeletionRequest,
  InitiateAccountDeletionResponse,
  OwnedClinicsResponse
} from './types';

export const hooks = {
  useGetOwnedClinics: (
    options?: AccountDeletionQueryOptions<OwnedClinicsResponse>
  ) => {
    return useQuery({
      queryKey: keys.ownedClinics,
      queryFn: functions.getOwnedClinics,
      ...options
    });
  },
  useGetEligibleOwners: (
    options?: AccountDeletionQueryOptions<EligibleOwnersResponse>
  ) => {
    return useQuery({
      queryKey: keys.eligibleOwners,
      queryFn: functions.getEligibleOwners,
      ...options
    });
  },
  useInitiateAccountDeletion: (
    options?: UseMutationOptions<
      InitiateAccountDeletionResponse,
      Error,
      InitiateAccountDeletionRequest,
      unknown
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.initiate,
      mutationFn: functions.initiateAccountDeletion,
      ...options,
      onSuccess: (data, variables, context, mutationContext) => {
        options?.onSuccess?.(data, variables, context, mutationContext);
      },
      onSettled: (data, error, variables, context, mutationContext) => {
        queryClient.invalidateQueries({ queryKey: keys.all });
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  }
};

export const accountDeletion = hooks;
