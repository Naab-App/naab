import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const prescriptionListIds = {
  patientId: 'patients'
} as const;

export const queries = {
  list: makeConvexQuery(convexApi.prescriptions.listDetailedForPatient, {
    ids: prescriptionListIds
  }),

  detail: makeConvexIdQuery(
    convexApi.prescriptions.get,
    'prescriptionId',
    'prescriptions'
  )
};

export const toPrescriptionListRequestArgs = queries.list.args;
export const toPrescriptionRequestArgs = queries.detail.args;
