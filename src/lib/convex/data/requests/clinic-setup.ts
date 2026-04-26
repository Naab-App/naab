import { api as convexApi } from '@/lib/convex/api';
import type {
  ActiveClinicSetupItem,
  ClinicSetupSelectionItem,
  CreateClinicSetupRequest,
  CreateClinicSetupResponse,
  SetActiveClinicSetupRequest,
  SetActiveClinicSetupResponse
} from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { requireConvexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';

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
    return await requireConvexClient().mutation(
      convexApi.clinics.create,
      castConvexArgs<FunctionArgs<typeof convexApi.clinics.create>>(body)
    );
  },
  setActiveClinic: async (
    body: SetActiveClinicSetupRequest
  ): Promise<SetActiveClinicSetupResponse> => {
    return await requireConvexClient().mutation(
      convexApi.clinics.setActive,
      castConvexArgs<FunctionArgs<typeof convexApi.clinics.setActive>>(body)
    );
  }
};
