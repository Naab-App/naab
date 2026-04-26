import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import {
  toTreatmentPlanListRequestArgs,
  toTreatmentPlanRequestArgs
} from '@/lib/convex/data/treatment-plans/queries';
import type {
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse
} from '@/lib/convex/data/treatment-plans/types';

async function getTreatmentPlansFn(
  params?: GetTreatmentPlansQueryParams
): Promise<TreatmentPlansListResponse> {
  return (await requireConvexClient().query(
    convexApi.treatmentPlans.listDetailed,
    toTreatmentPlanListRequestArgs(params)
  )) as TreatmentPlansListResponse;
}

async function getTreatmentPlanFn(
  treatmentPlanId: string
): Promise<TreatmentPlanResponse> {
  return (await requireConvexClient().query(
    convexApi.treatmentPlans.getDetailed,
    toTreatmentPlanRequestArgs(treatmentPlanId)
  )) as TreatmentPlanResponse;
}

export const functions = {
  getTreatmentPlans: getTreatmentPlansFn,
  getTreatmentPlan: getTreatmentPlanFn
};

export { getTreatmentPlanFn, getTreatmentPlansFn };
