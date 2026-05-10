import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';

type ReadCtx = QueryCtx | MutationCtx;

export async function getSystemRoleIdByName(
  ctx: ReadCtx,
  roleName: string
): Promise<Id<'roles'>> {
  const role = await ctx.db
    .query('roles')
    .withIndex('by_name_and_clinic', (q) =>
      q.eq('name', roleName).eq('clinicId', null)
    )
    .unique();

  if (!role) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  return role._id;
}





export async function loadRoleForClinic(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  roleId: Id<'roles'>
): Promise<Doc<'roles'>> {
  const role = await ctx.db.get(roleId);
  if (!role) {
    throw new AppError(ERROR_CODES.ROLE_NOT_FOUND);
  }

  if (role.clinicId !== null && role.clinicId !== clinicId) {
    throw new AppError(ERROR_CODES.ROLE_DOES_NOT_BELONG_TO_CLINIC);
  }

  return role;
}
