import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

export const adminUserListPageQuery = convexApi.adminUsers.list;

export const queries = {
  currentImpersonation: makeConvexQuery(
    convexApi.adminUsers.getCurrentImpersonation
  ),

  list: makeConvexQuery(convexApi.adminUsers.list),

  detail: makeConvexIdQuery(convexApi.adminUsers.get, 'userId', 'users'),

  clinicsForUser: makeConvexIdQuery(
    convexApi.adminUsers.listClinicsForUser,
    'userId',
    'users'
  )
};

export const toAdminUserListRequestArgs = queries.list.args;
export const toAdminUserRequestArgs = queries.detail.args;
export const toAdminUserClinicsRequestArgs = queries.clinicsForUser.args;
export const toCurrentImpersonationRequestArgs =
  queries.currentImpersonation.args;
