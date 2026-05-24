import type { AuthedQueryCtx, ClinicQueryCtx } from "../../functions";
import { collectAdminWarmupEntriesForPath } from "./adminHandlers";
import { collectAuthWarmupEntriesForPath } from "./authHandlers";
import {
  collectAppWarmupEntriesForPath,
  collectGlobalAppWarmupEntries,
} from "./handlers";
import { createClinicWarmupRunner } from "./runner";
import {
  isAdminWarmupPath,
  isAppWarmupPath,
  isAuthWarmupPath,
  normalizeWarmupPathname,
} from "./paths";
import type { WarmupClientHints, WarmupEntry, WarmupForPathsResult } from "./types";

function stableWarmupArgsKey(args: unknown): string {
  return JSON.stringify(args, (_key, value) =>
    typeof value === "bigint" ? value.toString() : value,
  );
}

export function dedupeWarmupEntries(entries: WarmupEntry[]): WarmupEntry[] {
  const seen = new Set<string>();
  const deduped: WarmupEntry[] = [];

  for (const entry of entries) {
    const key = `${entry.ref}:${stableWarmupArgsKey(entry.args)}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    deduped.push(entry);
  }

  return deduped;
}

export async function collectAppWarmup(
  ctx: ClinicQueryCtx,
  paths: string[],
  hints?: WarmupClientHints,
): Promise<WarmupForPathsResult> {
  const entries: WarmupEntry[] = [];
  const skippedPaths: string[] = [];
  const runner = createClinicWarmupRunner(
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
        ctx.clinicId,
        path,
        hints,
        ctx.dentistId,
      );
      entries.push(...pathEntries);
    } catch {
      skippedPaths.push(path);
    }
  }

  try {
    await collectGlobalAppWarmupEntries(runner, entries);
  } catch {
    // Global user-scoped warmup should not fail path-scoped warmup.
  }

  return {
    entries: dedupeWarmupEntries(entries),
    skippedPaths,
  };
}

export async function collectAuthWarmup(
  ctx: AuthedQueryCtx,
  paths: string[],
): Promise<WarmupForPathsResult> {
  const entries: WarmupEntry[] = [];
  const skippedPaths: string[] = [];

  for (const rawPath of paths) {
    const path = normalizeWarmupPathname(rawPath);
    if (!isAuthWarmupPath(path)) {
      skippedPaths.push(path);
      continue;
    }

    try {
      const pathEntries = await collectAuthWarmupEntriesForPath(ctx, path);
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

export async function collectAdminWarmup(
  ctx: AuthedQueryCtx,
  paths: string[],
): Promise<WarmupForPathsResult> {
  const entries: WarmupEntry[] = [];
  const skippedPaths: string[] = [];

  for (const rawPath of paths) {
    const path = normalizeWarmupPathname(rawPath);
    if (!isAdminWarmupPath(path)) {
      skippedPaths.push(path);
      continue;
    }

    try {
      const pathEntries = await collectAdminWarmupEntriesForPath(ctx, path);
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
