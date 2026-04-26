import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import { toPrescriptionRequestArgs } from '@/lib/convex/data/prescriptions/queries';
import type { PrescriptionResponse } from '@/lib/convex/data/prescriptions/types';

async function getPrescriptionFn(
  prescriptionId: string
): Promise<PrescriptionResponse> {
  return await requireConvexClient().query(
    convexApi.prescriptions.get,
    toPrescriptionRequestArgs(prescriptionId)
  );
}

export const functions = {
  getPrescription: getPrescriptionFn
};

export { getPrescriptionFn };
