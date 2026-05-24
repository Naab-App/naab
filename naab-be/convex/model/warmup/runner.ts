import type { FunctionArgs, FunctionReference } from "convex/server";
import type { WarmupQueryRef } from "./refs";
import type { WarmupEntry } from "./types";

type WarmupQuery = FunctionReference<"query", "public">;

export type WarmupQueryRunner = {
  runQuery<Query extends WarmupQuery>(
    query: Query,
    args: FunctionArgs<Query>,
  ): Promise<unknown>;
};

export async function runWarmupQuery<Query extends WarmupQuery>(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  ref: WarmupQueryRef,
  query: Query,
  args: FunctionArgs<Query>,
): Promise<void> {
  entries.push({ ref, args, data: await runner.runQuery(query, args) });
}
