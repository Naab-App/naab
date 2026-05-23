import type { StaffMemberPermissionsResponse } from '@/lib/convex/data/staff';

function buildServerOverrideEffects(
  memberPermissions: StaffMemberPermissionsResponse | null
) {
  const effects = new Map<string, 'grant' | 'revoke'>();

  for (const override of memberPermissions?.overrides ?? []) {
    effects.set(override.permissionName, override.effect);
  }

  return effects;
}

export function buildStaffDetailOverrideEffects(options: {
  pendingPermissions: Set<string> | null;
  rolePermissions: Set<string>;
  serverPermissions: Set<string>;
  memberPermissions: StaffMemberPermissionsResponse | null;
}) {
  const serverOverrideEffects = buildServerOverrideEffects(
    options.memberPermissions
  );

  if (!options.pendingPermissions) {
    return serverOverrideEffects;
  }

  const effects = new Map<string, 'grant' | 'revoke'>();
  const permissionNames = new Set([
    ...options.rolePermissions,
    ...options.pendingPermissions,
    ...options.serverPermissions,
    ...serverOverrideEffects.keys()
  ]);

  for (const permissionName of permissionNames) {
    const isRolePermission = options.rolePermissions.has(permissionName);
    const isEnabled = options.pendingPermissions.has(permissionName);

    if (isEnabled && !isRolePermission) {
      effects.set(permissionName, 'grant');
    } else if (!isEnabled && isRolePermission) {
      effects.set(permissionName, 'revoke');
    }
  }

  return effects;
}

export function resolveStaffDetailHasCustomPermissions(options: {
  pendingPermissions: Set<string> | null;
  overrideEffects: Map<string, 'grant' | 'revoke'>;
  memberPermissions: StaffMemberPermissionsResponse | null;
}) {
  if (options.pendingPermissions) {
    return options.overrideEffects.size > 0;
  }

  return options.memberPermissions?.hasCustomPermissions ?? false;
}
