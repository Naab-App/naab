import { apiClient } from '@/api/openapi-instance';

import type {
  AcceptOwnershipTransferRequest,
  AcceptOwnershipTransferResponse,
  CancelAccountDeletionResponse,
  InitiateAccountDeletionRequest,
  InitiateAccountDeletionResponse,
  OwnedClinicsResponse,
  PendingDeletionStatusResponse
} from './types';

export async function getOwnedClinicsFn(): Promise<OwnedClinicsResponse> {
  const response = await apiClient.GET(
    '/api/v1/account-deletion/owned-clinics'
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get owned clinics');
  }

  return response.data as OwnedClinicsResponse;
}

export async function getPendingDeletionStatusFn(): Promise<PendingDeletionStatusResponse> {
  const response = await apiClient.GET('/api/v1/account-deletion/status');

  if (response.data === undefined) {
    throw new Error('No data returned from get pending deletion status');
  }

  return response.data as PendingDeletionStatusResponse;
}

export async function initiateAccountDeletionFn(
  body: InitiateAccountDeletionRequest
): Promise<InitiateAccountDeletionResponse> {
  const response = await apiClient.POST('/api/v1/account-deletion/initiate', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from initiate account deletion');
  }

  return response.data as InitiateAccountDeletionResponse;
}

export async function cancelAccountDeletionFn(): Promise<CancelAccountDeletionResponse> {
  const response = await apiClient.POST('/api/v1/account-deletion/cancel');

  if (response.data === undefined) {
    throw new Error('No data returned from cancel account deletion');
  }

  return response.data as CancelAccountDeletionResponse;
}

export async function acceptOwnershipTransferFn(
  body: AcceptOwnershipTransferRequest
): Promise<AcceptOwnershipTransferResponse> {
  const response = await apiClient.POST(
    '/api/v1/account-deletion/accept-ownership-transfer',
    {
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from accept ownership transfer');
  }

  return response.data as AcceptOwnershipTransferResponse;
}
