import { v } from 'convex/values';
import { authedMutation, authedQuery } from './functions';
import {
  acceptMemberInvitation,
  declineMemberInvitation,
  listPendingInvitationsForUser
} from './model/invitations';

export const listMine = authedQuery({
  args: {},
  handler: async (ctx) => listPendingInvitationsForUser(ctx, ctx.userId)
});

export const accept = authedMutation({
  args: {
    clinicId: v.id('clinics')
  },
  handler: async (ctx, args) =>
    acceptMemberInvitation(ctx, {
      userId: ctx.userId,
      clinicId: args.clinicId
    })
});

export const reject = authedMutation({
  args: {
    clinicId: v.id('clinics')
  },
  handler: async (ctx, args) =>
    declineMemberInvitation(ctx, {
      userId: ctx.userId,
      clinicId: args.clinicId
    })
});
