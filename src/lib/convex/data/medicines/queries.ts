import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const medicineListIds = { clinicId: 'clinics' } as const;
const medicationSuggestionIds = { clinicId: 'clinics' } as const;

export const queries = {
  list: makeConvexQuery(convexApi.medicines.list, {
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

export const toMedicineListRequestArgs = queries.list.args;
export const toMedicationSuggestionRequestArgs = queries.suggestions.args;
export const toMedicineRequestArgs = queries.detail.args;
