import { apiClient } from '@/api/openapi-instance';

import type {
  EligibleOwnersResponse,
  InitiateAccountDeletionRequest,
  InitiateAccountDeletionResponse,
  OwnedClinicsResponse
} from './types';

async function getOwnedClinicsFn(): Promise<OwnedClinicsResponse> {
  const response = await apiClient.GET(
    '/api/v1/account-deletion/owned-clinics'
  );
  if (response.data === undefined) {
    throw new Error('No data returned from get owned clinics');
  }
  return response.data as OwnedClinicsResponse;
}

async function getEligibleOwnersFn(): Promise<EligibleOwnersResponse> {
  const response = await apiClient.GET(
    '/api/v1/account-deletion/eligible-owners'
  );
  if (response.data === undefined) {
    throw new Error('No data returned from get eligible owners');
  }
  return response.data as EligibleOwnersResponse;
}

async function initiateAccountDeletionFn(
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

export const functions = {
  getOwnedClinics: getOwnedClinicsFn,
  getEligibleOwners: getEligibleOwnersFn,
  initiateAccountDeletion: initiateAccountDeletionFn
};

export { getOwnedClinicsFn, getEligibleOwnersFn, initiateAccountDeletionFn };
