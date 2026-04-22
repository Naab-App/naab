import type { Permission } from '@/@types/generated/permissions';
import type { QueryClient } from '@/lib/react-query-compat';
import { keys } from './keys';
import type {
  GroupedPermissionsResponse,
  MemberPermissionsResponse,
  MyPermissionsResponse,
  SetMemberPermissionsRequest
} from './types';

export interface MemberPermissionsOptimisticContext {
  previousMemberPermissions: MemberPermissionsResponse | undefined;
}

function getPermissionNamesByIds(
  groupedPermissions: GroupedPermissionsResponse | undefined,
  permissionIds: string[]
): Permission[] {
  if (!groupedPermissions) return [];

  const permissionNameById = new Map<string, string>();
  for (const group of groupedPermissions.groups) {
    for (const permission of group.permissions) {
      permissionNameById.set(permission.id, permission.name);
    }
  }

  return permissionIds
    .map((permissionId) => permissionNameById.get(permissionId))
    .filter((permissionName): permissionName is Permission => !!permissionName);
}

export async function onMutateSetMemberPermissions(
  queryClient: QueryClient,
  memberId: string,
  body: SetMemberPermissionsRequest
): Promise<MemberPermissionsOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.member(memberId) });

  const previousMemberPermissions =
    queryClient.getQueryData<MemberPermissionsResponse>(keys.member(memberId));

  if (previousMemberPermissions) {
    const groupedPermissions =
      queryClient.getQueryData<GroupedPermissionsResponse>(keys.grouped());
    const optimisticPermissionNames = getPermissionNamesByIds(
      groupedPermissions,
      body.permissionIds
    );

    queryClient.setQueryData<MemberPermissionsResponse>(keys.member(memberId), {
      ...previousMemberPermissions,
      hasCustomPermissions: true,
      permissions:
        optimisticPermissionNames.length > 0
          ? optimisticPermissionNames
          : previousMemberPermissions.permissions
    });
  }

  return { previousMemberPermissions };
}

export async function onMutateResetMemberPermissions(
  queryClient: QueryClient,
  memberId: string
): Promise<MemberPermissionsOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.member(memberId) });

  const previousMemberPermissions =
    queryClient.getQueryData<MemberPermissionsResponse>(keys.member(memberId));

  if (previousMemberPermissions) {
    queryClient.setQueryData<MemberPermissionsResponse>(keys.member(memberId), {
      ...previousMemberPermissions,
      hasCustomPermissions: false,
      permissions: previousMemberPermissions.rolePermissions
    });
  }

  return { previousMemberPermissions };
}

export function onErrorMemberPermissions(
  queryClient: QueryClient,
  memberId: string,
  context: MemberPermissionsOptimisticContext | undefined
): void {
  if (!context?.previousMemberPermissions) return;

  queryClient.setQueryData(
    keys.member(memberId),
    context.previousMemberPermissions
  );
}

export function optimisticallyUpdateMyCommissionRate(
  queryClient: QueryClient,
  organizationId: string | null,
  userId: string | null,
  newCommissionRate: number
): MyPermissionsResponse | undefined {
  if (!organizationId || !userId) return undefined;

  const queryKey = keys.my({ organizationId, userId });
  const previous = queryClient.getQueryData<MyPermissionsResponse>(queryKey);

  if (previous) {
    queryClient.setQueryData<MyPermissionsResponse>(queryKey, {
      ...previous,
      commissionRate: newCommissionRate
    });
  }

  return previous;
}

export function restoreMyPermissions(
  queryClient: QueryClient,
  organizationId: string | null,
  userId: string | null,
  previous: MyPermissionsResponse | undefined
): void {
  if (!organizationId || !userId || !previous) return;

  queryClient.setQueryData(keys.my({ organizationId, userId }), previous);
}

export function invalidateMyPermissions(
  queryClient: QueryClient,
  organizationId?: string | null,
  userId?: string | null
): void {
  if (organizationId && userId) {
    queryClient.invalidateQueries({
      queryKey: keys.my({ organizationId, userId })
    });
  } else {
    queryClient.invalidateQueries({ queryKey: keys.all });
  }
}
