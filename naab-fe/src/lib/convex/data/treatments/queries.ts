import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const treatmentListIds = { clinicId: 'clinics' } as const;
const treatmentSummaryIds = { clinicId: 'clinics' } as const;
const treatmentFullListIds = { clinicId: 'clinics' } as const;

export const treatmentListPageQuery = convexApi.treatments.listPage;

export const queries = {
  list: makeConvexQuery(convexApi.treatments.listPage, {
    ids: treatmentListIds
  }),

  fullList: makeConvexQuery(convexApi.treatments.list, {
    ids: treatmentFullListIds
  }),

  summary: makeConvexQuery(convexApi.treatments.summary, {
    ids: treatmentSummaryIds
  }),

  detail: makeConvexIdQuery(
    convexApi.treatments.get,
    'treatmentId',
    'treatments'
  )
};

export const toTreatmentListRequestArgs = queries.list.args;
export const toTreatmentFullListRequestArgs = queries.fullList.args;
export const toTreatmentSummaryRequestArgs = queries.summary.args;
export const toTreatmentRequestArgs = queries.detail.args;
