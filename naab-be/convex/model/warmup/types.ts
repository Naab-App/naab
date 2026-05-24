import { type Infer, v } from "convex/values";

const warmupEntryValidator = v.object({
  ref: v.string(),
  args: v.any(),
  data: v.any(),
});

export type WarmupEntry = Infer<typeof warmupEntryValidator>;

export const warmupForPathsResultValidator = v.object({
  entries: v.array(warmupEntryValidator),
  skippedPaths: v.array(v.string()),
});

export type WarmupForPathsResult = Infer<typeof warmupForPathsResultValidator>;

export const warmupClientHintsValidator = v.object({
  stockBranchScope: v.optional(v.string()),
  timezoneOffsetMinutes: v.optional(v.number()),
});

export type WarmupClientHints = Infer<typeof warmupClientHintsValidator>;
