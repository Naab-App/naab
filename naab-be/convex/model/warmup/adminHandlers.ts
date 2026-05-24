import { api } from "../../_generated/api";
import type { AuthedQueryCtx } from "../../functions";
import { buildAdminUsersListParams } from "./defaults";
import type { AdminWarmupPath } from "@naab/shared/warmup-paths";
import { runWarmupQuery, type WarmupQueryRunner } from "./runner";
import type { WarmupEntry } from "./types";

export async function collectAdminWarmupEntriesForPath(
  ctx: AuthedQueryCtx,
  path: AdminWarmupPath,
): Promise<WarmupEntry[]> {
  const entries: WarmupEntry[] = [];
  if (path !== "/users") {
    return entries;
  }

  const runner: WarmupQueryRunner = {
    runQuery: (query, args) => ctx.runQuery(query, args),
  };
  await runWarmupQuery(
    runner,
    entries,
    "adminUsers:list",
    api.adminUsers.list,
    buildAdminUsersListParams(),
  );

  return entries;
}
