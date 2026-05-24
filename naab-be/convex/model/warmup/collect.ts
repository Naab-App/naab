import type { AuthedQueryCtx, ClinicQueryCtx } from "../../functions";
import { collectAdminWarmupEntriesForPath } from "./adminHandlers";
import { collectAppWarmupEntriesForPath } from "./handlers";
import type { WarmupQueryRunner } from "./runner";
import {
  isAdminWarmupPath,
  isAppWarmupPath,
  normalizeWarmupPathname,
} from "@naab/shared/warmup-paths";
import type { WarmupClientHints, WarmupEntry, WarmupForPathsResult } from "./types";

function dedupeWarmupEntries(entries: WarmupEntry[]): WarmupEntry[] {
  const seen = new Set<string>();
  const deduped: WarmupEntry[] = [];

  for (const entry of entries) {
    const key = `${entry.ref}:${JSON.stringify(entry.args)}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    deduped.push(entry);
  }

  return deduped;
}

async function collectWarmupForPaths<T extends string>(
  paths: string[],
  isPathSupported: (path: string) => path is T,
  collectForPath: (path: T) => Promise<WarmupEntry[]>,
): Promise<WarmupForPathsResult> {
  const entries: WarmupEntry[] = [];
  const skippedPaths: string[] = [];

  for (const rawPath of paths) {
    const path = normalizeWarmupPathname(rawPath);
    if (!isPathSupported(path)) {
      skippedPaths.push(path);
      continue;
    }

    try {
      entries.push(...(await collectForPath(path)));
    } catch {
      skippedPaths.push(path);
    }
  }

  return { entries: dedupeWarmupEntries(entries), skippedPaths };
}

export async function collectAppWarmup(
  ctx: ClinicQueryCtx,
  paths: string[],
  hints?: WarmupClientHints,
): Promise<WarmupForPathsResult> {
  const runner: WarmupQueryRunner = {
    runQuery: (query, args) => ctx.runQuery(query, args),
  };

  return collectWarmupForPaths(paths, isAppWarmupPath, (path) =>
    collectAppWarmupEntriesForPath(
      runner,
      ctx.clinicId,
      path,
      hints,
      ctx.dentistId,
    ),
  );
}

export async function collectAdminWarmup(
  ctx: AuthedQueryCtx,
  paths: string[],
): Promise<WarmupForPathsResult> {
  return collectWarmupForPaths(paths, isAdminWarmupPath, (path) =>
    collectAdminWarmupEntriesForPath(ctx, path),
  );
}
