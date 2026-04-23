import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  EligibleOwnersResponse,
  InitiateAccountDeletionRequest,
  InitiateAccountDeletionResponse,
  OwnedClinicsResponse
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getOwnedClinicsFn(): Promise<OwnedClinicsResponse> {
  return (await requireConvexClient().query(
    convexApi.accountDeletion.getOwnedClinics,
    {}
  )) as OwnedClinicsResponse;
}

async function getEligibleOwnersFn(): Promise<EligibleOwnersResponse> {
  return (await requireConvexClient().query(
    convexApi.accountDeletion.getEligibleOwners,
    {}
  )) as EligibleOwnersResponse;
}

async function initiateAccountDeletionFn(
  body: InitiateAccountDeletionRequest
): Promise<InitiateAccountDeletionResponse> {
  return (await requireConvexClient().mutation(
    convexApi.accountDeletion.initiate,
    {
      confirmEmail: body.confirmEmail,
      ...(body.newOwnerId ? { newOwnerId: body.newOwnerId } : {})
    }
  )) as InitiateAccountDeletionResponse;
}

export const functions = {
  getOwnedClinics: getOwnedClinicsFn,
  getEligibleOwners: getEligibleOwnersFn,
  initiateAccountDeletion: initiateAccountDeletionFn
};

export { getOwnedClinicsFn, getEligibleOwnersFn, initiateAccountDeletionFn };
