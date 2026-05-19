import { v } from "convex/values";

export const warmupEntryValidator = v.object({
  ref: v.string(),
  args: v.any(),
  data: v.any(),
});

export const warmupForPathsResultValidator = v.object({
  entries: v.array(warmupEntryValidator),
  skippedPaths: v.array(v.string()),
});

export type WarmupEntry = {
  ref: string;
  args: unknown;
  data: unknown;
};

export type WarmupForPathsResult = {
  entries: WarmupEntry[];
  skippedPaths: string[];
};

export const warmupClientHintsValidator = v.object({
  stockBranchScope: v.optional(v.string()),
  timezoneOffsetMinutes: v.optional(v.number()),
});

export type WarmupClientHints = {
  stockBranchScope?: string;
  timezoneOffsetMinutes?: number;
};
