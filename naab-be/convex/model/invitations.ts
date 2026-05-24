import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { AppError, ERROR_CODES } from '../lib/errors';
import { isDefined } from '../lib/listing';
import { SYSTEM_ROLES } from '../lib/rbac/constants';
import {
  getMemberStatus,
  isActiveMember,
  isPendingMember,
  loadClinicMemberById,
  loadMember
} from './authz/membership';
import { loadRoleForClinic } from './authz/roles';
import { insertDefaultDentistForMember } from './dentistProfile';
import { notifyClinicAdminsOfStaffChange } from './notifications';
import { refreshStaffMemberSearchText } from './staffSearch';
import { formatUserDisplayName } from './users';

type ReadCtx = QueryCtx | MutationCtx;
type WriteCtx = MutationCtx;


function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function findUserByEmail(
  ctx: WriteCtx,
  email: string
): Promise<Doc<'users'> | null> {
  return await ctx.db
    .query('users')
    .withIndex('email', (q) => q.eq('email', email))
    .unique();
}

export interface CreateMemberInvitationInput {
  clinicId: Id<'clinics'>;
  inviterId: Id<'users'>;
  email: string;
  roleId: Id<'roles'>;
}

export interface CreateMemberInvitationResult {
  memberId: Id<'clinicMembers'>;
  userId: Id<'users'>;
}


export async function createMemberInvitation(
  ctx: WriteCtx,
  input: CreateMemberInvitationInput
): Promise<CreateMemberInvitationResult> {
  
  const role = await loadRoleForClinic(ctx, input.clinicId, input.roleId);
  if (role.name === SYSTEM_ROLES.OWNER) {
    throw new AppError(ERROR_CODES.CANNOT_INVITE_AS_OWNER);
  }

  const email = normalizeEmail(input.email);
  const user = await findUserByEmail(ctx, email);
  if (!user) {
    throw new AppError(ERROR_CODES.USER_NOT_FOUND);
  }

  if (user._id === input.inviterId) {
    throw new AppError(ERROR_CODES.CANNOT_INVITE_SELF);
  }

  const existing = await loadMember(ctx, user._id, input.clinicId);
  if (existing) {
    if (isActiveMember(existing)) {
      throw new AppError(ERROR_CODES.ALREADY_A_CLINIC_MEMBER);
    }
    if (isPendingMember(existing)) {
      throw new AppError(ERROR_CODES.ALREADY_INVITED_TO_CLINIC);
    }
  }

  const now = Date.now();
  const memberId = await ctx.db.insert('clinicMembers', {
    userId: user._id,
    clinicId: input.clinicId,
    roleId: input.roleId,
    status: 'pending',
    invitedBy: input.inviterId,
    invitedAt: now,
    joinedAt: now
  });
  await refreshStaffMemberSearchText(ctx, memberId);

  if (role.name === SYSTEM_ROLES.DENTIST) {
    await insertDefaultDentistForMember(ctx, {
      memberId,
      at: now
    });
  }

  return { memberId, userId: user._id };
}


export async function listPendingInvitationsForUser(
  ctx: ReadCtx,
  userId: Id<'users'>
) {
  const memberships = await ctx.db
    .query('clinicMembers')
    .withIndex('by_user', (q) => q.eq('userId', userId))
    .collect();

  const results = await Promise.all(
    memberships
      .filter(
        (member) => member.deletedAt === undefined && isPendingMember(member)
      )
      .map(async (member) => {
        const [clinic, role, inviter] = await Promise.all([
          ctx.db.get(member.clinicId),
          ctx.db.get(member.roleId),
          member.invitedBy ? ctx.db.get(member.invitedBy) : null
        ]);

        if (!clinic) {
          return null;
        }

        return {
          memberId: member._id,
          clinic: {
            id: clinic._id,
            name: clinic.name,
            slug: clinic.slug,
            logo: clinic.logo ?? null
          },
          role: role?.name ?? null,
          invitedAt: member.invitedAt ?? member.joinedAt,
          invitedBy: inviter
            ? {
                id: inviter._id,
                name: inviter.name ?? null,
                email: inviter.email ?? null
              }
            : null
        };
      })
  );

  return results
    .filter(isDefined)
    .sort((a, b) => b.invitedAt - a.invitedAt);
}

export async function acceptMemberInvitation(
  ctx: WriteCtx,
  params: { userId: Id<'users'>; clinicId: Id<'clinics'> }
): Promise<{ memberId: Id<'clinicMembers'>; clinicId: Id<'clinics'> }> {
  const member = await loadMember(ctx, params.userId, params.clinicId);
  if (!member) {
    throw new AppError(ERROR_CODES.INVITATION_NOT_FOUND);
  }

  if (getMemberStatus(member) !== 'pending') {
    throw new AppError(ERROR_CODES.INVITATION_NOT_PENDING);
  }

  const now = Date.now();
  await ctx.db.patch(member._id, {
    status: 'active',
    acceptedAt: now,
    joinedAt: now
  });

  const [role, user] = await Promise.all([
    ctx.db.get(member.roleId),
    ctx.db.get(params.userId)
  ]);
  await notifyClinicAdminsOfStaffChange(ctx, {
    clinicId: params.clinicId,
    actorUserId: params.userId,
    affectedUserId: params.userId,
    affectedUserName: formatUserDisplayName(user),
    roleName: role?.name ?? null,
    changeType: 'added'
  });

  return { memberId: member._id, clinicId: params.clinicId };
}


export async function declineMemberInvitation(
  ctx: WriteCtx,
  params: { userId: Id<'users'>; clinicId: Id<'clinics'> }
): Promise<{ memberId: Id<'clinicMembers'> }> {
  const member = await loadMember(ctx, params.userId, params.clinicId);
  if (!member) {
    throw new AppError(ERROR_CODES.INVITATION_NOT_FOUND);
  }

  if (getMemberStatus(member) !== 'pending') {
    throw new AppError(ERROR_CODES.INVITATION_NOT_PENDING);
  }

  await ctx.db.patch(member._id, { deletedAt: Date.now() });

  return { memberId: member._id };
}


export async function cancelMemberInvitation(
  ctx: WriteCtx,
  params: { clinicId: Id<'clinics'>; memberId: Id<'clinicMembers'> }
): Promise<{ memberId: Id<'clinicMembers'> }> {
  const member = await loadClinicMemberById(ctx, params.clinicId, params.memberId);
  if (!member) {
    throw new AppError(ERROR_CODES.INVITATION_NOT_FOUND);
  }

  if (getMemberStatus(member) !== 'pending') {
    throw new AppError(ERROR_CODES.INVITATION_NOT_PENDING);
  }

  await ctx.db.patch(member._id, { deletedAt: Date.now() });

  return { memberId: member._id };
}
