import { getAuthSessionId } from "@convex-dev/auth/server";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import type { ClinicQueryCtx } from "../../functions";
import { loadMemberContext } from "../authz/memberContext";
import { applyTemporarySuperAdminBootstrap } from "../superAdminBootstrap";

export async function loadWarmupClinicQueryCtx(
  ctx: QueryCtx,
  userId: Id<"users">,
): Promise<ClinicQueryCtx | null> {
  const user = await ctx.db.get(userId);
  if (!user) {
    return null;
  }

  const sessionId = await getAuthSessionId(ctx);
  const session = sessionId ? await ctx.db.get(sessionId) : null;
  const activeClinicId =
    session?.impersonatedActiveClinicId ?? user.activeClinicId;
  if (!activeClinicId) {
    return null;
  }

  const memberCtx = await loadMemberContext(ctx, userId, activeClinicId);
  if (!memberCtx) {
    return null;
  }

  return {
    ...ctx,
    userId,
    currentUser: applyTemporarySuperAdminBootstrap({
      ...user,
      activeClinicId,
    }),
    clinicId: activeClinicId,
    ...memberCtx,
  } as ClinicQueryCtx;
}
