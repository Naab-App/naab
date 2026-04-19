import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type { ClinicRole } from './types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export const functions = {
  listForClinic: async (clinicId: string): Promise<ClinicRole[]> => {
    return await requireConvexClient().query(convexApi.roles.listForClinic, {
      clinicId
    });
  }
};
