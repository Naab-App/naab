import { v } from 'convex/values';
import { authedMutation, authedQuery } from './functions';
import {
  acceptMemberInvitation,
  declineMemberInvitation
} from './model/invitations';
import { isDefined } from './lib/listing';
import { isPendingMember } from './model/authz/membership';
import { notifyClinicAdminsOfStaffChange } from './model/notifications';
import { formatUserDisplayName } from './model/users';


export const listMine = authedQuery({
  args: {},
  handler: async (ctx) => {
    const memberships = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user', (q) => q.eq('userId', ctx.userId))
      .collect();

    const pending = memberships.filter(
      (member) => member.deletedAt === undefined && isPendingMember(member)
    );

    const results = await Promise.all(
      pending.map(async (member) => {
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
});


export const accept = authedMutation({
  args: {
    clinicId: v.id('clinics')
  },
  handler: async (ctx, args) => {
    const result = await acceptMemberInvitation(ctx, {
      userId: ctx.userId,
      clinicId: args.clinicId
    });

    const [member, user] = await Promise.all([
      ctx.db.get(result.memberId),
      ctx.db.get(ctx.userId)
    ]);
    if (member) {
      const role = await ctx.db.get(member.roleId);
      await notifyClinicAdminsOfStaffChange(ctx, {
        clinicId: args.clinicId,
        actorUserId: ctx.userId,
        affectedUserId: ctx.userId,
        affectedUserName: formatUserDisplayName(user),
        roleName: role?.name ?? null,
        changeType: 'added'
      });
    }

    return result;
  }
});


export const reject = authedMutation({
  args: {
    clinicId: v.id('clinics')
  },
  handler: async (ctx, args) => {
    return await declineMemberInvitation(ctx, {
      userId: ctx.userId,
      clinicId: args.clinicId
    });
  }
});
