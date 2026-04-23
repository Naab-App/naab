import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  ActiveClinicSetupItem,
  ClinicSetupSelectionItem,
  CreateClinicSetupRequest,
  CreateClinicSetupResponse,
  SetActiveClinicSetupRequest,
  SetActiveClinicSetupResponse
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export const functions = {
  getClinics: async (): Promise<ClinicSetupSelectionItem[]> => {
    return await requireConvexClient().query(
      convexApi.clinics.listForSelection,
      {}
    );
  },
  getActiveClinic: async (): Promise<ActiveClinicSetupItem | null> => {
    return await requireConvexClient().query(convexApi.clinics.getActive, {});
  },
  createClinic: async (
    body: CreateClinicSetupRequest
  ): Promise<CreateClinicSetupResponse> => {
    return await requireConvexClient().mutation(convexApi.clinics.create, body);
  },
  setActiveClinic: async (
    body: SetActiveClinicSetupRequest
  ): Promise<SetActiveClinicSetupResponse> => {
    return await requireConvexClient().mutation(
      convexApi.clinics.setActive,
      body
    );
  }
};
