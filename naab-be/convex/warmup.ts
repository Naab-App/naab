import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { authedQuery, clinicQuery } from "./functions";
import { collectAdminWarmup } from "./model/warmup/collect";
import { userIsSuperAdminOrTemporaryBootstrap } from "./model/superAdminBootstrap";
import { ERROR_CODES, isAppErrorWithCode } from "./lib/errors";
import { collectAppWarmup, collectAuthWarmup } from "./model/warmup/collect";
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

export const forAuthPaths = authedQuery({
  args: {
    paths: v.array(v.string()),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    return await collectAuthWarmup(ctx, args.paths);
  },
});

/** Action entrypoint for clients where bundled auth queries fail on self-hosted Convex. */
export const forAuthPathsAction = action({
  args: {
    paths: v.array(v.string()),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { entries: [], skippedPaths: args.paths };
    }

    try {
      return await ctx.runQuery(internal.internal.warmup.forAuthPathsCollect, {
        userId,
        paths: args.paths,
      });
    } catch (error) {
      if (isAppErrorWithCode(error, ERROR_CODES.UNAUTHENTICATED)) {
        return { entries: [], skippedPaths: args.paths };
      }

      throw error;
    }
  },
});

function isWarmupAuthOrClinicError(error: unknown): boolean {
  return (
    isAppErrorWithCode(error, ERROR_CODES.UNAUTHENTICATED) ||
    isAppErrorWithCode(error, ERROR_CODES.CLINIC_NOT_FOUND) ||
    isAppErrorWithCode(error, ERROR_CODES.NOT_A_CLINIC_MEMBER)
  );
}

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
      return { entries: [], skippedPaths: args.paths };
    }

    try {
      return await ctx.runQuery(internal.internal.warmup.forAppPathsCollect, {
        userId,
        paths: args.paths,
        clientHints: args.clientHints,
      });
    } catch (error) {
      if (isWarmupAuthOrClinicError(error)) {
        return { entries: [], skippedPaths: args.paths };
      }

      throw error;
    }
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
