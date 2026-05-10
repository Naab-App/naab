import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  currentUser: makeConvexQuery(convexApi.users.getCurrentUser),

  authAccounts: makeConvexQuery(convexApi.users.listCurrentUserAuthAccounts)
};

export const toCurrentUserRequestArgs = queries.currentUser.args;
export const toCurrentUserAuthAccountsRequestArgs = queries.authAccounts.args;
