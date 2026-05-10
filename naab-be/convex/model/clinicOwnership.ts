import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import { AppError, ERROR_CODES } from '../lib/errors';
import { SYSTEM_ROLES } from '../lib/rbac/constants';
import { getSystemRoleIdByName } from './authz/roles';
import { isActiveMember, loadMember } from './authz/membership';

export async function transferClinicOwnership(
  ctx: MutationCtx,
  args: {
    clinicId: Id<'clinics'>;
    currentOwnerId: Id<'users'>;
    newOwnerId: Id<'users'>;
  }
) {
  if (args.currentOwnerId === args.newOwnerId) {
    throw new AppError(ERROR_CODES.CANNOT_TRANSFER_TO_SELF);
  }

  const clinic = await ctx.db.get(args.clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  if (clinic.ownerId !== args.currentOwnerId) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  const [currentOwnerMember, newOwnerMember] = await Promise.all([
    loadMember(ctx, args.currentOwnerId, args.clinicId),
    loadMember(ctx, args.newOwnerId, args.clinicId)
  ]);

  if (!currentOwnerMember || !isActiveMember(currentOwnerMember)) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  if (!newOwnerMember || !isActiveMember(newOwnerMember)) {
    throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
  }

  const [ownerRoleId, adminRoleId] = await Promise.all([
    getSystemRoleIdByName(ctx, SYSTEM_ROLES.OWNER),
    getSystemRoleIdByName(ctx, SYSTEM_ROLES.ADMIN)
  ]);

  const timestamp = Date.now();

  await ctx.db.patch(args.clinicId, {
    ownerId: args.newOwnerId,
    updatedAt: timestamp
  });

  if (newOwnerMember.roleId !== ownerRoleId) {
    await ctx.db.patch(newOwnerMember._id, { roleId: ownerRoleId });
  }

  if (currentOwnerMember.roleId === ownerRoleId) {
    await ctx.db.patch(currentOwnerMember._id, { roleId: adminRoleId });
  }

  return {
    clinicId: args.clinicId,
    previousOwnerMemberId: currentOwnerMember._id,
    newOwnerMemberId: newOwnerMember._id,
    transferredAt: timestamp
  };
}
