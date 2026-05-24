import { v } from 'convex/values';
import { clinicMutation, clinicQuery, requireClinicPermission } from './functions';
import { PERMISSIONS } from './lib/rbac/constants';
import {
  getMemberPermissions,
  listGroupedPermissions,
  setMemberPermissions
} from './model/authz/memberPermissions';

export const getGrouped = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_READ);

    return { groups: await listGroupedPermissions(ctx) };
  }
});

export const getMember = clinicQuery({
  args: {
    memberId: v.id('clinicMembers')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_READ);

    return await getMemberPermissions(ctx, ctx.clinicId, args.memberId);
  }
});

export const setMember = clinicMutation({
  args: {
    memberId: v.id('clinicMembers'),
    permissionNames: v.array(v.string())
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_UPDATE);

    return await setMemberPermissions(
      ctx,
      ctx.clinicId,
      args.memberId,
      args.permissionNames
    );
  }
});
