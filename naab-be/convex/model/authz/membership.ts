import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';

type ReadCtx = QueryCtx | MutationCtx;
type MemberStatus = 'active' | 'pending';

export function getMemberStatus(member: Doc<'clinicMembers'>): MemberStatus {
  return member.status ?? 'active';
}

export const isPendingMember = (member: Doc<'clinicMembers'>) =>
  getMemberStatus(member) === 'pending';

export const isActiveMember = (member: Doc<'clinicMembers'>) =>
  getMemberStatus(member) === 'active';

export async function loadMember(
  ctx: ReadCtx,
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
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  memberId: Id<'clinicMembers'>
): Promise<Doc<'clinicMembers'> | null> {
  const member = await ctx.db.get(memberId);
  if (!member || member.deletedAt !== undefined || member.clinicId !== clinicId) {
    return null;
  }

  return member;
}
