import type {
  StaffGroupedPermissionsResponse,
  StaffPermissionGroup,
  StaffPermissionItem
} from '@/lib/convex/data/staff';
import {
  DASHBOARD_INFORMATION_RESOURCES,
  DASHBOARD_INFORMATION_RESOURCE_KEY,
  MERGED_RESOURCE_KEY,
  RESOURCES_TO_MERGE,
  STAFF_PERMISSION_UI_GROUPS
} from '@/constants/pages/_app/staff-detail';
import { getStaffBackendPermissionNames } from '@/hooks/pages/_app/staff-detail/permission-toggle';

function mergeGroupsForDisplay(
  groups: StaffPermissionGroup[],
  resourcesToMerge: Set<string>,
  displayResource: string
): StaffPermissionGroup[] {
  const mergedPermissions = groups
    .filter((group) => resourcesToMerge.has(group.resource))
    .flatMap((group) => group.permissions);
  const displayGroups = groups.filter(
    (group) => !resourcesToMerge.has(group.resource)
  );

  if (mergedPermissions.length === 0) {
    return displayGroups;
  }

  displayGroups.push({
    resource: displayResource,
    permissions: mergedPermissions
  });

  return displayGroups;
}

function mergeStaffAndRolesForDisplay(
  groups: StaffPermissionGroup[]
): StaffPermissionGroup[] {
  const mergedPermissions = groups
    .filter((group) => RESOURCES_TO_MERGE.has(group.resource))
    .flatMap((group) => group.permissions);

  const displayGroups = groups.filter(
    (group) => !RESOURCES_TO_MERGE.has(group.resource)
  );

  if (mergedPermissions.length === 0) {
    return displayGroups;
  }

  const permissionsByAction = new Map<string, StaffPermissionItem>();

  for (const permission of mergedPermissions) {
    const existingPermission = permissionsByAction.get(permission.action);
    const shouldReplaceExisting =
      !existingPermission ||
      (existingPermission.resource === 'staff' &&
        permission.resource === 'roles');

    if (shouldReplaceExisting) {
      permissionsByAction.set(permission.action, permission);
    }
  }

  displayGroups.push({
    resource: MERGED_RESOURCE_KEY,
    permissions: [...permissionsByAction.values()]
  });

  return displayGroups;
}

function buildAvailableBackendPermissionNames(
  groupedPermissions: StaffGroupedPermissionsResponse | null
) {
  const names = new Set<string>();

  for (const group of groupedPermissions?.groups ?? []) {
    for (const permission of group.permissions) {
      names.add(permission.name);
    }
  }

  return names;
}

function filterPermissionGroupsByAvailableBackendPermissions(
  groups: StaffPermissionGroup[],
  availableBackendPermissionNames: Set<string>
): StaffPermissionGroup[] {
  if (availableBackendPermissionNames.size === 0) {
    return [];
  }

  return groups
    .map((group) => ({
      ...group,
      permissions: group.permissions.filter((permission) =>
        getStaffBackendPermissionNames(permission.name).every(
          (permissionName) =>
            availableBackendPermissionNames.has(permissionName)
        )
      )
    }))
    .filter((group) => group.permissions.length > 0);
}

export function buildStaffDetailPermissionGroups(
  groupedPermissions: StaffGroupedPermissionsResponse | null
): StaffPermissionGroup[] {
  const availableBackendPermissionNames =
    buildAvailableBackendPermissionNames(groupedPermissions);
  const rawPermissionGroups = filterPermissionGroupsByAvailableBackendPermissions(
    STAFF_PERMISSION_UI_GROUPS,
    availableBackendPermissionNames
  );

  return mergeStaffAndRolesForDisplay(
    mergeGroupsForDisplay(
      rawPermissionGroups,
      DASHBOARD_INFORMATION_RESOURCES,
      DASHBOARD_INFORMATION_RESOURCE_KEY
    )
  );
}

export function buildStaffDetailRawPermissionGroups(
  groupedPermissions: StaffGroupedPermissionsResponse | null
): StaffPermissionGroup[] {
  const availableBackendPermissionNames =
    buildAvailableBackendPermissionNames(groupedPermissions);

  return filterPermissionGroupsByAvailableBackendPermissions(
    STAFF_PERMISSION_UI_GROUPS,
    availableBackendPermissionNames
  );
}
