import { AppError, ERROR_CODES } from "../errors";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";

export interface RateLimitConfig {
  bucket: string;
  /** Maximum number of tokens (i.e. requests) the bucket can hold. */
  capacity: number;
  /** Refill amount per refillIntervalMs. */
  refillTokens: number;
  /** Refill cadence in milliseconds. */
  refillIntervalMs: number;
}

/** 30 messages per minute per user. Generous enough for typing, strict enough
 *  to stop a runaway client from hammering the model. */
export const AI_MESSAGE_RATE_LIMIT: RateLimitConfig = {
  bucket: "ai_message",
  capacity: 30,
  refillTokens: 30,
  refillIntervalMs: 60_000,
};

export async function consumeRateLimit(
  ctx: MutationCtx,
  userId: Id<"users">,
  config: RateLimitConfig,
  now: number,
): Promise<void> {
  const row = await ctx.db
    .query("aiRateLimitBuckets")
    .withIndex("by_user_and_bucket", (q) =>
      q.eq("userId", userId).eq("bucket", config.bucket),
    )
    .unique();

  if (!row) {
    await ctx.db.insert("aiRateLimitBuckets", {
      userId,
      bucket: config.bucket,
      tokens: config.capacity - 1,
      refilledAt: now,
    });
    return;
  }

  const elapsed = now - row.refilledAt;
  const refillCycles = Math.floor(elapsed / config.refillIntervalMs);
  const refilledTokens = refillCycles * config.refillTokens;
  const tokensAfterRefill = Math.min(
    config.capacity,
    row.tokens + Math.max(0, refilledTokens),
  );
  const refilledAt =
    refillCycles > 0 ? row.refilledAt + refillCycles * config.refillIntervalMs : row.refilledAt;

  if (tokensAfterRefill <= 0) {
    throw new AppError(ERROR_CODES.AI_RATE_LIMITED);
  }

  await ctx.db.patch(row._id, {
    tokens: tokensAfterRefill - 1,
    refilledAt,
  });
}
