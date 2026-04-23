import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  GroupedPermissionsResponse,
  MemberPermissionsResponse,
  MyPermissionsResponse,
  SetMemberPermissionsRequest
} from '../common/api-types';

import type { Permission } from '@/@types/generated/permissions';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getMyPermissionsFn() {
  const ctx = await requireConvexClient().query(
    convexApi.clinicMembers.getContext,
    {}
  );

  return {
    isOwner: ctx.isOwner,
    role: ctx.role,
    permissions: ctx.permissions as Permission[],
    dentistId: ctx.dentistId,
    commissionRate: ctx.commissionRate ?? 0
  } satisfies MyPermissionsResponse;
}

async function getGroupedPermissionsFn() {
  return (await requireConvexClient().query(
    convexApi.memberPermissions.getGrouped,
    {}
  )) as GroupedPermissionsResponse;
}

async function getMemberPermissionsFn(memberId: string) {
  return (await requireConvexClient().query(
    convexApi.memberPermissions.getMember,
    { memberId }
  )) as MemberPermissionsResponse;
}

async function setMemberPermissionsFn(
  memberId: string,
  body: SetMemberPermissionsRequest
) {
  const groupedResponse = await requireConvexClient().query(
    convexApi.memberPermissions.getGrouped,
    {}
  );
  const idToName = new Map<string, string>();
  for (const g of groupedResponse.groups) {
    for (const p of g.permissions) {
      idToName.set(p.id, p.name);
    }
  }
  const permissionNames = body.permissionIds
    .map((id) => idToName.get(id))
    .filter((n): n is string => Boolean(n));

  return (await requireConvexClient().mutation(
    convexApi.memberPermissions.setMember,
    { memberId, permissionNames }
  )) as MemberPermissionsResponse;
}

async function resetMemberPermissionsFn(memberId: string) {
  return (await requireConvexClient().mutation(
    convexApi.memberPermissions.resetMember,
    { memberId }
  )) as MemberPermissionsResponse;
}

export const functions = {
  getMyPermissions: getMyPermissionsFn,
  getGroupedPermissions: getGroupedPermissionsFn,
  getMemberPermissions: getMemberPermissionsFn,
  setMemberPermissions: setMemberPermissionsFn,
  resetMemberPermissions: resetMemberPermissionsFn
};

export {
  getMyPermissionsFn,
  getGroupedPermissionsFn,
  getMemberPermissionsFn,
  setMemberPermissionsFn,
  resetMemberPermissionsFn
};
