import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  list: makeConvexQuery(convexApi.clinicMembers.list),

  context: makeConvexQuery(convexApi.clinicMembers.getContext),

  permissionGroups: makeConvexQuery(convexApi.memberPermissions.getGrouped),

  memberPermissions: makeConvexIdQuery(
    convexApi.memberPermissions.getMember,
    'memberId',
    'clinicMembers'
  )
};

