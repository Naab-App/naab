import type { StaffPermissionGroup } from '@/lib/convex/data/staff';
import {
  CLINIC_RESOURCE_KEY,
  STAFF_PERMISSION_ACTION_BUCKET
} from '@/constants/pages/_app/staff-detail';
import {
  BRANCH_VIEW_DEPENDENCY_RESOURCES,
  buildPermissionActionsMap,
  enableMedicinesView,
  enableResourceView,
  getActionCascadeRank,
  getDependencyResourceKey,
  getStaffBackendPermissionNames,
  setPermissions,
  setRankedResourcePermissions,
  setResourcePermissions
} from '@/utils/pages/_app/staff-detail/permission-toggle-helpers';

interface ApplyStaffPermissionToggleOptions {
  currentPermissions: Set<string>;
  permissionGroups: StaffPermissionGroup[];
  permissionName: string;
}

export { getStaffBackendPermissionNames };

export function applyStaffPermissionToggle(
  options: ApplyStaffPermissionToggleOptions
) {
  const permissionsByResource = buildPermissionActionsMap(
    options.permissionGroups
  );
  const currentPermissions = new Set(options.currentPermissions);
  const backendPermissionNames = getStaffBackendPermissionNames(
    options.permissionName
  );
  const [resource, action] = options.permissionName.split(':');
  const dependencyResource = resource
    ? getDependencyResourceKey(resource)
    : undefined;
  const actionMap = dependencyResource
    ? permissionsByResource.get(dependencyResource)
    : undefined;
  const actionPermissions = actionMap?.get(action) ?? backendPermissionNames;
  const isActionEnabled = backendPermissionNames.every((backendName) =>
    currentPermissions.has(backendName)
  );
  const actionBucket = STAFF_PERMISSION_ACTION_BUCKET[action];
  const actionCascadeRank = action ? getActionCascadeRank(action) : null;

  setPermissions(currentPermissions, actionPermissions, !isActionEnabled);

  if (!isActionEnabled && actionCascadeRank !== null) {
    setRankedResourcePermissions(
      currentPermissions,
      actionMap,
      (rank) => rank < actionCascadeRank,
      true
    );
  }

  if (!isActionEnabled && dependencyResource === 'prescriptions') {
    enableMedicinesView(currentPermissions, permissionsByResource);
  }

  if (
    !isActionEnabled &&
    dependencyResource === CLINIC_RESOURCE_KEY &&
    action !== 'read'
  ) {
    enableResourceView(
      currentPermissions,
      permissionsByResource,
      CLINIC_RESOURCE_KEY
    );
  }

  if (
    !isActionEnabled &&
    actionCascadeRank !== null &&
    dependencyResource &&
    BRANCH_VIEW_DEPENDENCY_RESOURCES.has(dependencyResource)
  ) {
    enableResourceView(currentPermissions, permissionsByResource, 'branches');
    enableResourceView(currentPermissions, permissionsByResource, 'treatments');
  }

  if (isActionEnabled && actionCascadeRank !== null) {
    setRankedResourcePermissions(
      currentPermissions,
      actionMap,
      (rank) => rank > actionCascadeRank,
      false
    );
  }

  if (isActionEnabled && actionBucket === 'view') {
    if (dependencyResource === CLINIC_RESOURCE_KEY && action === 'read') {
      setResourcePermissions(
        currentPermissions,
        permissionsByResource.get(CLINIC_RESOURCE_KEY),
        false
      );
    }
    if (dependencyResource === 'medicines') {
      setResourcePermissions(
        currentPermissions,
        permissionsByResource.get('prescriptions'),
        false
      );
    } else if (dependencyResource === 'branches') {
      for (const branchResource of BRANCH_VIEW_DEPENDENCY_RESOURCES) {
        setResourcePermissions(
          currentPermissions,
          permissionsByResource.get(branchResource),
          false
        );
      }
    }
  }

  return currentPermissions;
}
