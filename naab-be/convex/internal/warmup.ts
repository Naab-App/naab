import { getAuthSessionId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalQuery } from "../_generated/server";
import type { ClinicQueryCtx } from "../functions";
import { collectAdminWarmup, collectAppWarmup } from "../model/warmup/collect";
import { userIsSuperAdminOrTemporaryBootstrap } from "../model/superAdminBootstrap";
import {
  warmupClientHintsValidator,
  warmupForPathsResultValidator,
  type WarmupClientHints,
  type WarmupForPathsResult,
} from "../model/warmup/types";
import { loadMemberContext } from "../model/authz/memberContext";
import { applyTemporarySuperAdminBootstrap } from "../model/superAdminBootstrap";

/** DB-only lookup for action warmup (no nested public runQuery). */
export const getActiveClinicIdForUser = internalQuery({
  args: {
    userId: v.id("users"),
  },
  returns: v.union(v.id("clinics"), v.null()),
  handler: async (ctx, args): Promise<Id<"clinics"> | null> => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      return null;
    }

    const sessionId = await getAuthSessionId(ctx);
    const session = sessionId ? await ctx.db.get(sessionId) : null;
    const activeClinicId =
      session?.impersonatedActiveClinicId ?? user.activeClinicId;

    return activeClinicId ?? null;
  },
});

export const forAppPathsCollect = internalQuery({
  args: {
    userId: v.id("users"),
    paths: v.array(v.string()),
    clientHints: v.optional(warmupClientHintsValidator),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      return { entries: [], skippedPaths: args.paths };
    }

    const sessionId = await getAuthSessionId(ctx);
    const session = sessionId ? await ctx.db.get(sessionId) : null;
    const activeClinicId =
      session?.impersonatedActiveClinicId ?? user.activeClinicId;
    if (!activeClinicId) {
      return { entries: [], skippedPaths: args.paths };
    }

    const memberCtx = await loadMemberContext(ctx, args.userId, activeClinicId);
    if (!memberCtx) {
      return { entries: [], skippedPaths: args.paths };
    }

    const clinicCtx = {
      ...ctx,
      userId: args.userId,
      currentUser: applyTemporarySuperAdminBootstrap({
        ...user,
        activeClinicId,
      }),
      clinicId: activeClinicId as Id<"clinics">,
      ...memberCtx,
    } as ClinicQueryCtx;

    return await collectAppWarmup(
      clinicCtx,
      args.paths,
      args.clientHints as WarmupClientHints | undefined,
    );
  },
});

export const forAdminPathsCollect = internalQuery({
  args: {
    userId: v.id("users"),
    paths: v.array(v.string()),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      return { entries: [], skippedPaths: args.paths };
    }

    const liftedUser = applyTemporarySuperAdminBootstrap(user);
    if (!userIsSuperAdminOrTemporaryBootstrap(liftedUser)) {
      return {
        entries: [],
        skippedPaths: args.paths,
      };
    }

    const authedCtx = {
      ...ctx,
      userId: args.userId,
      currentUser: liftedUser,
    } as ClinicQueryCtx;

    return await collectAdminWarmup(authedCtx, args.paths);
  },
});
