import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const familyListIds = {
  clinicId: 'clinics'
} as const;

export const familyListPageQuery = convexApi.families.list;

export const queries = {
  list: makeConvexQuery(convexApi.families.list, {
    ids: familyListIds
  }),

  detail: makeConvexIdQuery(convexApi.families.get, 'familyId', 'families')
};

export const toFamilyListRequestArgs = queries.list.args;
export const toFamilyRequestArgs = queries.detail.args;
