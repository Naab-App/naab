import {
  type MutationListenerOptions,
  useMutation,
  useQuery
} from '@/lib/react-query-compat';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { functions as requestFunctions } from './requests';
import { keys } from './keys';
import type {
  InitiateAccountDeletionRequest,
  InitiateAccountDeletionResponse
} from './types';

export const hooks = {
  useGetOwnedClinics: () => {
    return useQuery({
      queryKey: keys.ownedClinics,
      queryFn: requestFunctions.getOwnedClinics,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    });
  },
  useGetEligibleOwners: () => {
    return useQuery({
      queryKey: keys.eligibleOwners,
      queryFn: requestFunctions.getEligibleOwners,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    });
  },
  useInitiateAccountDeletion: (
    options?: MutationListenerOptions<
      InitiateAccountDeletionResponse,
      Error,
      InitiateAccountDeletionRequest,
      unknown
    >
  ) => {
    return useMutation({
      mutationKey: keys.initiate,
      mutationFn: requestFunctions.initiateAccountDeletion,
      ...options
    });
  }
};
