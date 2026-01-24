import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { accountDeletionKeys } from './keys';
import {
  getEligibleOwnersFn,
  getOwnedClinicsFn,
  initiateAccountDeletionFn
} from './requests';
import type {
  AccountDeletionQueryOptions,
  EligibleOwnersResponse,
  InitiateAccountDeletionRequest,
  InitiateAccountDeletionResponse,
  OwnedClinicsResponse
} from './types';

export const accountDeletion = {
  useGetOwnedClinics: (
    options?: AccountDeletionQueryOptions<OwnedClinicsResponse>
  ) => {
    return useQuery({
      queryKey: accountDeletionKeys.ownedClinics,
      queryFn: getOwnedClinicsFn,
      ...options
    });
  },
  useGetEligibleOwners: (
    options?: AccountDeletionQueryOptions<EligibleOwnersResponse>
  ) => {
    return useQuery({
      queryKey: accountDeletionKeys.eligibleOwners,
      queryFn: getEligibleOwnersFn,
      ...options
    });
  },
  useInitiateAccountDeletion: (
    options?: UseMutationOptions<
      InitiateAccountDeletionResponse,
      Error,
      InitiateAccountDeletionRequest
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: accountDeletionKeys.initiate,
      mutationFn: initiateAccountDeletionFn,
      ...options,
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({ queryKey: accountDeletionKeys.all });
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
