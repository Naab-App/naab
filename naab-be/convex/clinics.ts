import { v } from 'convex/values';
import {
  authedMutation,
  authedQuery,
  clinicMutation,
  clinicQuery
} from './functions';
import { AppError, ERROR_CODES } from './lib/errors';
import { loadMemberContext } from './model/authz/memberContext';
import {
  activateClinicForUser,
  checkClinicSlugAvailability,
  createClinicForUser,
  leaveClinicMembership,
  listClinicsForSelection,
  loadActiveClinicForUser,
  patchActiveClinicSelection,
  requireClinic,
  transferOwnedClinicWithPassword
} from './model/clinics';

export const create = authedMutation({
  args: {
    name: v.string(),
    slug: v.string(),
    logo: v.optional(v.string())
  },
  handler: async (ctx, args) => createClinicForUser(ctx, ctx.currentUser, args)
});

export const listForSelection = authedQuery({
  args: {
    currentTimestamp: v.optional(v.number())
  },
  handler: async (ctx, args) =>
    listClinicsForSelection(
      ctx,
      ctx.userId,
      ctx.currentUser.activeClinicId,
      args.currentTimestamp ?? Date.now()
    )
});

export const getActive = authedQuery({
  args: {},
  handler: async (ctx) =>
    loadActiveClinicForUser(ctx, ctx.userId, ctx.currentUser.activeClinicId)
});

export const setActive = authedMutation({
  args: {
    clinicId: v.id('clinics')
  },
  handler: async (ctx, args) => {
    const [clinic, memberCtx] = await Promise.all([
      ctx.db.get(args.clinicId),
      loadMemberContext(ctx, ctx.userId, args.clinicId)
    ]);

    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    if (!memberCtx) {
      throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }

    return activateClinicForUser(ctx, ctx.userId, clinic, memberCtx.roleName);
  }
});

export const clearActive = authedMutation({
  args: {},
  handler: async (ctx) => {
    await patchActiveClinicSelection(ctx, ctx.userId, undefined);

    return { clinicId: null };
  }
});

export const get = clinicQuery({
  args: {},
  handler: async (ctx) => requireClinic(ctx, ctx.clinicId)
});

export const leave = clinicMutation({
  args: {},
  handler: async (ctx) =>
    leaveClinicMembership(ctx, {
      userId: ctx.userId,
      clinicId: ctx.clinicId,
      activeClinicId: ctx.currentUser.activeClinicId
    })
});

export const checkSlug = authedQuery({
  args: {
    slug: v.string()
  },
  handler: async (ctx, args) => checkClinicSlugAvailability(ctx, args.slug)
});

export const transferOwnership = clinicMutation({
  args: {
    newOwnerId: v.id('users'),
    password: v.string()
  },
  handler: async (ctx, args) =>
    transferOwnedClinicWithPassword(ctx, {
      clinicId: ctx.clinicId,
      currentOwner: ctx.currentUser,
      newOwnerId: args.newOwnerId,
      password: args.password
    })
});
