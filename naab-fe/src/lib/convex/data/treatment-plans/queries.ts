import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const treatmentPlanListIds = {
  patientId: 'patients'
} as const;

export const queries = {
  list: makeConvexQuery(convexApi.treatmentPlans.listDetailed, {
    ids: treatmentPlanListIds
  }),

  detail: makeConvexIdQuery(
    convexApi.treatmentPlans.getDetailed,
    'treatmentPlanId',
    'treatmentPlans'
  )
};

export const toTreatmentPlanListRequestArgs = queries.list.args;
export const toTreatmentPlanRequestArgs = queries.detail.args;
