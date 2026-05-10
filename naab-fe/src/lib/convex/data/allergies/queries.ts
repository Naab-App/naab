import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const allergyListIds = { clinicId: 'clinics' } as const;
const patientAllergiesIds = {
  clinicId: 'clinics',
  patientId: 'patients'
} as const;

export const queries = {
  list: makeConvexQuery(convexApi.allergies.list, {
    ids: allergyListIds
  }),

  detail: makeConvexIdQuery(convexApi.allergies.get, 'allergyId', 'allergies'),

  patient: makeConvexQuery(convexApi.patientAllergies.listForPatient, {
    ids: patientAllergiesIds
  })
};

export const allergyListQuery = convexApi.allergies.list;

export const toAllergyListRequestArgs = queries.list.args;
export const toAllergyRequestArgs = queries.detail.args;
export const toPatientAllergiesRequestArgs = queries.patient.args;
