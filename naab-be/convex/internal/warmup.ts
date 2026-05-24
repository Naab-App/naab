import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { collectAppWarmup } from "../model/warmup/collect";
import { loadWarmupClinicQueryCtx } from "../model/warmup/clinicContext";
import {
  warmupClientHintsValidator,
  warmupForPathsResultValidator,
  type WarmupForPathsResult,
} from "../model/warmup/types";

export const forAppPathsCollect = internalQuery({
  args: {
    userId: v.id("users"),
    paths: v.array(v.string()),
    clientHints: v.optional(warmupClientHintsValidator),
  },
  returns: warmupForPathsResultValidator,
  handler: async (ctx, args): Promise<WarmupForPathsResult> => {
    const clinicCtx = await loadWarmupClinicQueryCtx(ctx, args.userId);
    if (!clinicCtx) {
      return { entries: [], skippedPaths: args.paths };
    }

    return await collectAppWarmup(
      clinicCtx,
      args.paths,
      args.clientHints,
    );
  },
});
