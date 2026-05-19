import type { Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { internal } from "../../_generated/api";
import {
  isAppWarmupPath,
  normalizeWarmupPathname,
} from "./paths";
import { collectAppWarmupEntriesForPath } from "./handlers";
import { createActionWarmupRunner } from "./runner";
import type { WarmupClientHints, WarmupForPathsResult } from "./types";
import { dedupeWarmupEntries } from "./collect";

export async function collectAppWarmupFromAction(
  ctx: ActionCtx,
  userId: Id<"users">,
  paths: string[],
  hints?: WarmupClientHints,
): Promise<WarmupForPathsResult> {
  const clinicId = await ctx.runQuery(
    internal.internal.warmup.getActiveClinicIdForUser,
    { userId },
  );
  if (!clinicId) {
    return {
      entries: [],
      skippedPaths: paths.map((path) => normalizeWarmupPathname(path)),
    };
  }

  const entries: WarmupForPathsResult["entries"] = [];
  const skippedPaths: string[] = [];
  const runner = createActionWarmupRunner(
    (query, args) => ctx.runQuery(query, args),
  );

  for (const rawPath of paths) {
    const path = normalizeWarmupPathname(rawPath);
    if (!isAppWarmupPath(path)) {
      skippedPaths.push(path);
      continue;
    }

    try {
      const pathEntries = await collectAppWarmupEntriesForPath(
        runner,
        clinicId,
        path,
        hints,
      );
      entries.push(...pathEntries);
    } catch {
      skippedPaths.push(path);
    }
  }

  return {
    entries: dedupeWarmupEntries(entries),
    skippedPaths,
  };
}
