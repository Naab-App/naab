import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import type { CustomCtx as InferCustomCtx } from "convex-helpers/server/customFunctions";
import {
  customMutation,
  customQuery,
} from "convex-helpers/server/customFunctions";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { AppError, ERROR_CODES } from "./lib/errors";
import type { PermissionString } from "./lib/rbac/constants";
import { loadMemberContext } from "./model/authz/memberContext";
import { requirePermission } from "./model/authz/permissions";
import { applyTemporarySuperAdminBootstrap } from "./model/superAdminBootstrap";

export type { PermissionString } from "./lib/rbac/constants";

type AuthableCtx = QueryCtx | MutationCtx;

async function loadAuthenticatedUser(
  ctx: AuthableCtx,
): Promise<{ userId: Id<"users">; currentUser: Doc<"users"> }> {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  const currentUser = await ctx.db.get(userId);
  if (!currentUser) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }
  if (currentUser.archivedAt !== undefined) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  const liftedUser = applyTemporarySuperAdminBootstrap(currentUser);

  const sessionId = await getAuthSessionId(ctx);
  const session = sessionId ? await ctx.db.get(sessionId) : null;
  const impersonatedActiveClinicId = session?.impersonatedActiveClinicId;
  if (impersonatedActiveClinicId) {
    return {
      userId,
      currentUser: {
        ...liftedUser,
        activeClinicId: impersonatedActiveClinicId,
      },
    };
  }

  return { userId, currentUser: liftedUser };
}

async function loadActiveClinicMembership(
  ctx: AuthableCtx,
  userId: Id<"users">,
  currentUser: Doc<"users">,
) {
  const clinicId = currentUser.activeClinicId;
  if (!clinicId) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  const memberCtx = await loadMemberContext(ctx, userId, clinicId);
  if (!memberCtx) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  return {
    clinicId,
    memberCtx,
  };
}

async function loadClinicMembership(
  ctx: AuthableCtx,
  clinicId: Id<"clinics"> | undefined,
) {
  const authed = await loadAuthenticatedUser(ctx);
  const resolvedClinicId = clinicId ?? authed.currentUser.activeClinicId;
  if (!resolvedClinicId) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  const memberCtx = await loadMemberContext(
    ctx,
    authed.userId,
    resolvedClinicId,
  );
  if (!memberCtx) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  return {
    authed,
    clinicId: resolvedClinicId,
    memberCtx,
  };
}

export const authedQuery = customQuery(query, {
  args: {},
  input: async (ctx) => {
    const authed = await loadAuthenticatedUser(ctx);
    return { ctx: authed, args: {} };
  },
});

export const authedMutation = customMutation(mutation, {
  args: {},
  input: async (ctx) => {
    const authed = await loadAuthenticatedUser(ctx);
    return { ctx: authed, args: {} };
  },
});

export const activeClinicQuery = customQuery(query, {
  args: {},
  input: async (ctx) => {
    const authed = await loadAuthenticatedUser(ctx);
    const activeClinic = await loadActiveClinicMembership(
      ctx,
      authed.userId,
      authed.currentUser,
    );

    return {
      ctx: {
        ...authed,
        clinicId: activeClinic.clinicId,
        ...activeClinic.memberCtx,
      },
      args: {},
    };
  },
});

export const activeClinicMutation = customMutation(mutation, {
  args: {},
  input: async (ctx) => {
    const authed = await loadAuthenticatedUser(ctx);
    const activeClinic = await loadActiveClinicMembership(
      ctx,
      authed.userId,
      authed.currentUser,
    );

    return {
      ctx: {
        ...authed,
        clinicId: activeClinic.clinicId,
        ...activeClinic.memberCtx,
      },
      args: {},
    };
  },
});

export const clinicQuery = customQuery(query, {
  args: { clinicId: v.optional(v.id("clinics")) },
  input: async (ctx, { clinicId }) => {
    const clinic = await loadClinicMembership(ctx, clinicId);

    return {
      ctx: { ...clinic.authed, clinicId: clinic.clinicId, ...clinic.memberCtx },
      args: {},
    };
  },
});

export const clinicMutation = customMutation(mutation, {
  args: { clinicId: v.optional(v.id("clinics")) },
  input: async (ctx, { clinicId }) => {
    const clinic = await loadClinicMembership(ctx, clinicId);

    return {
      ctx: { ...clinic.authed, clinicId: clinic.clinicId, ...clinic.memberCtx },
      args: {},
    };
  },
});

export type AuthedQueryCtx = InferCustomCtx<typeof authedQuery>;
export type AuthedMutationCtx = InferCustomCtx<typeof authedMutation>;
export type ActiveClinicQueryCtx = InferCustomCtx<typeof activeClinicQuery>;
export type ActiveClinicMutationCtx = InferCustomCtx<
  typeof activeClinicMutation
>;
export type ClinicQueryCtx = InferCustomCtx<typeof clinicQuery>;
export type ClinicMutationCtx = InferCustomCtx<typeof clinicMutation>;

export function requireClinicPermission(
  ctx: { permissions: ReadonlySet<string> },
  permission: PermissionString,
): void {
  requirePermission(ctx.permissions, permission);
}
