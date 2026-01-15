import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { accountDeletionKeys } from './keys';
import {
  acceptOwnershipTransferFn,
  cancelAccountDeletionFn,
  getOwnedClinicsFn,
  getPendingDeletionStatusFn,
  initiateAccountDeletionFn
} from './requests';
import type {
  AcceptOwnershipTransferRequest,
  AcceptOwnershipTransferResponse,
  AccountDeletionQueryOptions,
  CancelAccountDeletionResponse,
  InitiateAccountDeletionRequest,
  InitiateAccountDeletionResponse,
  OwnedClinicsResponse,
  PendingDeletionStatusResponse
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

  useGetPendingDeletionStatus: (
    options?: AccountDeletionQueryOptions<PendingDeletionStatusResponse>
  ) => {
    return useQuery({
      queryKey: accountDeletionKeys.status,
      queryFn: getPendingDeletionStatusFn,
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
  },

  useCancelAccountDeletion: (
    options?: UseMutationOptions<CancelAccountDeletionResponse, Error, void>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: accountDeletionKeys.cancel,
      mutationFn: cancelAccountDeletionFn,
      ...options,
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({ queryKey: accountDeletionKeys.all });
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAcceptOwnershipTransfer: (
    options?: UseMutationOptions<
      AcceptOwnershipTransferResponse,
      Error,
      AcceptOwnershipTransferRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: accountDeletionKeys.acceptOwnership,
      mutationFn: acceptOwnershipTransferFn,
      ...options,
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({ queryKey: accountDeletionKeys.all });
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
