import type { FunctionArgs, FunctionReference } from "convex/server";
import type { WarmupEntry } from "./types";

export type WarmupQuery = FunctionReference<"query", "public">;

export interface WarmupQueryRunner {
  runQuery<Query extends WarmupQuery>(
    query: Query,
    args: FunctionArgs<Query>,
  ): Promise<unknown>;
}

export async function runWarmupQuery<Query extends WarmupQuery>(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  ref: string,
  query: Query,
  args: FunctionArgs<Query>,
): Promise<void> {
  const data = await runner.runQuery(query, args);
  entries.push({ ref, args, data });
}

export function createActionWarmupRunner(
  runQuery: WarmupQueryRunner["runQuery"],
): WarmupQueryRunner {
  return { runQuery };
}

export function createClinicWarmupRunner(
  runQuery: WarmupQueryRunner["runQuery"],
): WarmupQueryRunner {
  return { runQuery };
}
