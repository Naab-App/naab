import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const medicineListIds = { clinicId: 'clinics' } as const;
const medicationSuggestionIds = { clinicId: 'clinics' } as const;

export const medicineListQuery = convexApi.medicines.list;

export const queries = {
  list: makeConvexQuery(medicineListQuery, {
    ids: medicineListIds
  }),

  suggestions: makeConvexQuery(convexApi.medicines.listSuggestions, {
    ids: medicationSuggestionIds
  }),

  detail: makeConvexIdQuery(
    convexApi.medicines.get,
    'medicineId',
    'prescriptionTemplates'
  )
};
