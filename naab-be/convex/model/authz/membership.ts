import { getAuthUserId } from '@convex-dev/auth/server';
import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';

type ReadCtx = QueryCtx | MutationCtx;
type DbReadCtx = Pick<ReadCtx, 'db'>;


export type MemberStatus = 'active' | 'pending';

export function getMemberStatus(member: Doc<'clinicMembers'>): MemberStatus {
  return member.status ?? 'active';
}

export function isPendingMember(member: Doc<'clinicMembers'>): boolean {
  return getMemberStatus(member) === 'pending';
}

export function isActiveMember(member: Doc<'clinicMembers'>): boolean {
  return getMemberStatus(member) === 'active';
}


export async function loadMember(
  ctx: DbReadCtx,
  userId: Id<'users'>,
  clinicId: Id<'clinics'>
): Promise<Doc<'clinicMembers'> | null> {
  const members = await ctx.db
    .query('clinicMembers')
    .withIndex('by_user_and_clinic', (q) =>
      q.eq('userId', userId).eq('clinicId', clinicId)
    )
    .collect();

  return members.find((member) => member.deletedAt === undefined) ?? null;
}

export async function loadClinicMemberById(
  ctx: DbReadCtx,
  clinicId: Id<'clinics'>,
  memberId: Id<'clinicMembers'>
): Promise<Doc<'clinicMembers'> | null> {
  const member = await ctx.db.get(memberId);
  if (!member || member.deletedAt !== undefined || member.clinicId !== clinicId) {
    return null;
  }

  return member;
}

export async function requireMember(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>
): Promise<Doc<'clinicMembers'>> {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  const member = await loadMember(ctx, userId, clinicId);
  if (!member) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  return member;
}
