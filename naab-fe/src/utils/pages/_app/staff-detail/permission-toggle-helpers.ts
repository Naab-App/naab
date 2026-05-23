import type { StaffPermissionGroup } from '@/lib/convex/data/staff';
import {
  DASHBOARD_INFORMATION_RESOURCES,
  DASHBOARD_INFORMATION_RESOURCE_KEY,
  MERGED_RESOURCE_KEY,
  RESOURCES_TO_MERGE,
  STAFF_PERMISSION_ACTION_BUCKET,
  UI_PERMISSION_BACKEND_PERMISSION_NAMES
} from '@/constants/pages/_app/staff-detail';

export const BRANCH_VIEW_DEPENDENCY_RESOURCES = new Set([
  'invoices',
  'visits_treatment_plans'
]);

export function getDependencyResourceKey(resource: string) {
  if (DASHBOARD_INFORMATION_RESOURCES.has(resource)) {
    return DASHBOARD_INFORMATION_RESOURCE_KEY;
  }

  if (RESOURCES_TO_MERGE.has(resource)) {
    return MERGED_RESOURCE_KEY;
  }

  return resource;
}

export function getStaffBackendPermissionNames(
  permissionName: string
): readonly string[] {
  return (
    UI_PERMISSION_BACKEND_PERMISSION_NAMES[permissionName] ?? [permissionName]
  );
}

export function buildPermissionActionsMap(groups: StaffPermissionGroup[]) {
  const permissionsByResource = new Map<string, Map<string, Set<string>>>();

  for (const group of groups) {
    const dependencyResource = getDependencyResourceKey(group.resource);
    const actionMap =
      permissionsByResource.get(dependencyResource) ??
      new Map<string, Set<string>>();

    for (const permission of group.permissions) {
      const actionPermissions =
        actionMap.get(permission.action) ?? new Set<string>();
      for (const backendPermissionName of getStaffBackendPermissionNames(
        permission.name
      )) {
        actionPermissions.add(backendPermissionName);
      }
      actionMap.set(permission.action, actionPermissions);
    }

    permissionsByResource.set(dependencyResource, actionMap);
  }

  return permissionsByResource;
}

export function setPermissions(
  permissions: Set<string>,
  permissionNames: Iterable<string>,
  enabled: boolean
) {
  for (const permissionName of permissionNames) {
    if (enabled) {
      permissions.add(permissionName);
    } else {
      permissions.delete(permissionName);
    }
  }
}

export function enableResourceView(
  permissions: Set<string>,
  permissionsByResource: Map<string, Map<string, Set<string>>>,
  resource: string
) {
  const viewPermissions =
    permissionsByResource.get(resource)?.get('read') ??
    new Set(getStaffBackendPermissionNames(`${resource}:read`));

  setPermissions(permissions, viewPermissions, true);
}

export function getActionCascadeRank(action: string) {
  if (action === 'read_all') {
    return 3;
  }

  const bucket = STAFF_PERMISSION_ACTION_BUCKET[action];

  if (bucket === 'view') {
    return 0;
  }

  if (bucket === 'create') {
    return 1;
  }

  if (bucket === 'edit') {
    return 2;
  }

  return null;
}

export function setRankedResourcePermissions(
  permissions: Set<string>,
  actionMap: Map<string, Set<string>> | undefined,
  predicate: (rank: number) => boolean,
  enabled: boolean
) {
  if (!actionMap) {
    return;
  }

  for (const [action, actionPermissions] of actionMap) {
    const rank = getActionCascadeRank(action);

    if (rank !== null && predicate(rank)) {
      setPermissions(permissions, actionPermissions, enabled);
    }
  }
}

export function setResourcePermissions(
  permissions: Set<string>,
  actionMap: Map<string, Set<string>> | undefined,
  enabled: boolean
) {
  if (!actionMap) {
    return;
  }

  for (const actionPermissions of actionMap.values()) {
    setPermissions(permissions, actionPermissions, enabled);
  }
}

export function enableMedicinesView(
  permissions: Set<string>,
  permissionsByResource: Map<string, Map<string, Set<string>>>
) {
  enableResourceView(permissions, permissionsByResource, 'medicines');
}
