import { v } from 'convex/values';
import { clinicQuery, requireClinicPermission } from './functions';
import { SYSTEM_ROLE_NAMES } from './lib/rbac/catalog';
import { PERMISSIONS } from './lib/rbac/constants';
import { listRolePermissionNames } from './model/authz/rolePermissions';

export const listForClinic = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_READ);
    const [systemRoles, clinicRoles] = await Promise.all([
      ctx.db
        .query('roles')
        .withIndex('by_clinic', (q) => q.eq('clinicId', null))
        .collect(),
      ctx.db
        .query('roles')
        .withIndex('by_clinic', (q) => q.eq('clinicId', ctx.clinicId))
        .collect()
    ]);

    const roles = [...systemRoles, ...clinicRoles];
    const hydrated = await Promise.all(
      roles.map(async (role) => ({
        ...role,
        permissions: await listRolePermissionNames(ctx, role._id)
      }))
    );

    return hydrated.sort((a, b) => {
      const aIndex = SYSTEM_ROLE_NAMES.indexOf(a.name as never);
      const bIndex = SYSTEM_ROLE_NAMES.indexOf(b.name as never);
      const aSystem = aIndex >= 0;
      const bSystem = bIndex >= 0;

      if (aSystem && bSystem) {
        return aIndex - bIndex;
      }
      if (aSystem) {
        return -1;
      }
      if (bSystem) {
        return 1;
      }
      return a.name.localeCompare(b.name);
    });
  }
});

