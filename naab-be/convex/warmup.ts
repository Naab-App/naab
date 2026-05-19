import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { authedQuery, clinicQuery } from "./functions";
import { collectAdminWarmup } from "./model/warmup/collect";
import { userIsSuperAdminOrTemporaryBootstrap } from "./model/superAdminBootstrap";
import { AppError, ERROR_CODES } from "./lib/errors";
import { collectAppWarmup } from "./model/warmup/collect";
import {
  warmupClientHintsValidator,
  warmupForPathsResultValidator,
  type WarmupForPathsResult,
} from "./model/warmup/types";

export const forAppPaths = clinicQuery({
  args: {
    paths: v.array(v.string()),
    clientHints: v.optional(warmupClientHintsValidator),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    return await collectAppWarmup(ctx, args.paths, args.clientHints);
  },
});

/** Action entrypoint for clients where bundled clinic queries fail on self-hosted Convex. */
export const forAppPathsAction = action({
  args: {
    paths: v.array(v.string()),
    clientHints: v.optional(warmupClientHintsValidator),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }

    return await ctx.runQuery(internal.internal.warmup.forAppPathsCollect, {
      userId,
      paths: args.paths,
      clientHints: args.clientHints,
    });
  },
});

export const forAdminPaths = authedQuery({
  args: {
    paths: v.array(v.string()),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    if (!userIsSuperAdminOrTemporaryBootstrap(ctx.currentUser)) {
      return {
        entries: [],
        skippedPaths: args.paths,
      };
    }

    return await collectAdminWarmup(ctx, args.paths);
  },
});

export const forAdminPathsAction = action({
  args: {
    paths: v.array(v.string()),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }

    return await ctx.runQuery(internal.internal.warmup.forAdminPathsCollect, {
      userId,
      paths: args.paths,
    });
  },
});
