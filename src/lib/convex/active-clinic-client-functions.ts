import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';

const activeClinicArgs = {} as FunctionArgs<typeof convexApi.clinics.getActive>;

export async function getActiveClinicSelection() {
  return await requireConvexClient().query(
    convexApi.clinics.getActive,
    activeClinicArgs
  );
}

export const activeClinicFunctions = {
  getActiveClinicSelection
};
