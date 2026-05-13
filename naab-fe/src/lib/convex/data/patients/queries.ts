import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const patientListIds = {
  clinicId: 'clinics',
  familyId: 'families',
  excludeFamilyId: 'families',
  primaryDentistId: 'dentists'
} as const;
const patientSummaryIds = { clinicId: 'clinics' } as const;

export const patientListPageQuery = convexApi.patients.list;

export const queries = {
  list: makeConvexQuery(convexApi.patients.list, {
    ids: patientListIds
  }),

  summary: makeConvexQuery(convexApi.patients.getSummary, {
    ids: patientSummaryIds
  }),

  detail: makeConvexIdQuery(convexApi.patients.get, 'patientId', 'patients'),

  dentists: makeConvexIdQuery(
    convexApi.patients.getDentists,
    'patientId',
    'patients'
  )
};

export const toPatientListRequestArgs = queries.list.args;
export const toPatientSummaryRequestArgs = queries.summary.args;
export const toPatientRequestArgs = queries.detail.args;
export const toPatientDentistsRequestArgs = queries.dentists.args;
