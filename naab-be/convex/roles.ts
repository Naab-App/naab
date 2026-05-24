import { clinicQuery, requireClinicPermission } from './functions';
import { PERMISSIONS } from './lib/rbac/constants';
import { listRolesWithPermissionsForClinic } from './model/authz/roles';

export const listForClinic = clinicQuery({
  args: {},
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.ROLES_READ);
    return listRolesWithPermissionsForClinic(ctx, ctx.clinicId);
  }
});
