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

export const toStaffListRequestArgs = queries.list.args;
export const toStaffContextRequestArgs = queries.context.args;
export const toStaffPermissionGroupsRequestArgs = queries.permissionGroups.args;
export const toStaffMemberPermissionsRequestArgs =
  queries.memberPermissions.args;
