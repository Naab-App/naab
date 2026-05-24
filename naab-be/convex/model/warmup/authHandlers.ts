import { api } from "../../_generated/api";
import type { AuthedQueryCtx } from "../../functions";
import type { FunctionArgs, FunctionReference } from "convex/server";
import type { AuthWarmupPath } from "./paths";
import { WARMUP_QUERY_REF } from "./refs";
import type { WarmupEntry } from "./types";

type WarmupQuery = FunctionReference<"query", "public">;

async function runWarmupQuery<Query extends WarmupQuery>(
  ctx: AuthedQueryCtx,
  entries: WarmupEntry[],
  ref: string,
  query: Query,
  args: FunctionArgs<Query>,
): Promise<void> {
  const data = await ctx.runQuery(query, args);
  entries.push({ ref, args, data });
}

export async function collectAuthWarmupEntriesForPath(
  ctx: AuthedQueryCtx,
  path: AuthWarmupPath,
): Promise<WarmupEntry[]> {
  const entries: WarmupEntry[] = [];

  switch (path) {
    case "/select-clinic":
      await runWarmupQuery(
        ctx,
        entries,
        WARMUP_QUERY_REF.clinicsListForSelection,
        api.clinics.listForSelection,
        {},
      );
      await runWarmupQuery(
        ctx,
        entries,
        WARMUP_QUERY_REF.clinicsGetActive,
        api.clinics.getActive,
        {},
      );
      break;
    default:
      break;
  }

  return entries;
}
