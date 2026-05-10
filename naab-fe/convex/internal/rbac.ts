import { internalMutation } from '../_generated/server';
import { ensureRbacSeeded } from '../model/authz/rbacSeed';


export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    await ensureRbacSeeded(ctx);

    const [permissions, roles, rolePermissions] = await Promise.all([
      ctx.db.query('permissions').collect(),
      ctx.db.query('roles').collect(),
      ctx.db.query('rolePermissions').collect()
    ]);

    return {
      permissions: permissions.length,
      roles: roles.length,
      rolePermissions: rolePermissions.length
    };
  }
});
