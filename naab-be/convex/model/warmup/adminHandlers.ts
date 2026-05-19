import { api } from "../../_generated/api";
import type { AuthedQueryCtx } from "../../functions";
import type { FunctionArgs, FunctionReference } from "convex/server";
import {
  buildAdminUsersListParams,
  buildAdminUsersSourceListParams,
} from "./defaults";
import type { AdminWarmupPath } from "./paths";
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

export async function collectAdminWarmupEntriesForPath(
  ctx: AuthedQueryCtx,
  path: AdminWarmupPath,
): Promise<WarmupEntry[]> {
  const entries: WarmupEntry[] = [];
  const nowMs = Date.now();

  if (path === "/users") {
    await runWarmupQuery(
      ctx,
      entries,
      WARMUP_QUERY_REF.adminUsersList,
      api.adminUsers.list,
      buildAdminUsersListParams(nowMs),
    );
    await runWarmupQuery(
      ctx,
      entries,
      WARMUP_QUERY_REF.adminUsersList,
      api.adminUsers.list,
      buildAdminUsersSourceListParams(nowMs),
    );
  }

  return entries;
}
