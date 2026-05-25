import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalQuery } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import { PERMISSIONS } from "../lib/rbac/constants";
import type { PermissionString } from "../lib/rbac/constants";
import { requireAccessiblePatient } from "../model/authz/patients";
import { loadMemberContext } from "../model/authz/memberContext";
import { requirePermission } from "../model/authz/permissions";

type ReadCtx = Pick<QueryCtx | MutationCtx, "db">;

async function resolveEffectiveClinicId(
  ctx: ReadCtx,
  args: {
    userId: Id<"users">;
    authSessionId: Id<"authSessions"> | null | undefined;
    clinicIdArg: Id<"clinics"> | undefined;
  },
): Promise<Id<"clinics">> {
  const user = await ctx.db.get(args.userId);
  if (!user || user.archivedAt !== undefined) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  let clinicId: Id<"clinics"> | undefined =
    args.clinicIdArg ?? user.activeClinicId ?? undefined;

  if (args.authSessionId) {
    const session = await ctx.db.get(args.authSessionId);
    if (session?.impersonatedActiveClinicId) {
      clinicId = session.impersonatedActiveClinicId;
    }
  }

  if (!clinicId) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  return clinicId;
}

export async function loadActionClinicContext(
  ctx: ReadCtx,
  args: {
    userId: Id<"users">;
    authSessionId: Id<"authSessions"> | null | undefined;
    clinicIdArg: Id<"clinics"> | undefined;
  },
) {
  const clinicId = await resolveEffectiveClinicId(ctx, args);
  const memberCtx = await loadMemberContext(ctx, args.userId, clinicId);
  if (!memberCtx) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  return {
    userId: args.userId,
    clinicId,
    ...memberCtx,
  };
}

export const requireClinicMembershipForAction = internalQuery({
  args: {
    userId: v.id("users"),
    authSessionId: v.optional(v.union(v.id("authSessions"), v.null())),
    clinicIdArg: v.optional(v.id("clinics")),
  },
  returns: v.object({
    clinicId: v.id("clinics"),
  }),
  handler: async (ctx, args) => {
    const actionCtx = await loadActionClinicContext(ctx, {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
    });

    return { clinicId: actionCtx.clinicId };
  },
});

export const requireClinicPermissionForAction = internalQuery({
  args: {
    userId: v.id("users"),
    authSessionId: v.optional(v.union(v.id("authSessions"), v.null())),
    clinicIdArg: v.optional(v.id("clinics")),
    permission: v.string(),
  },
  returns: v.object({
    clinicId: v.id("clinics"),
    isOwner: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const actionCtx = await loadActionClinicContext(ctx, {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
    });

    requirePermission(actionCtx.permissions, args.permission as PermissionString);

    return { clinicId: actionCtx.clinicId, isOwner: actionCtx.isOwner };
  },
});

export const requirePatientAttachmentCreateAccess = internalQuery({
  args: {
    userId: v.id("users"),
    authSessionId: v.optional(v.union(v.id("authSessions"), v.null())),
    clinicIdArg: v.optional(v.id("clinics")),
    patientId: v.id("patients"),
  },
  returns: v.object({
    clinicId: v.id("clinics"),
  }),
  handler: async (ctx, args) => {
    const clinicId = await resolveEffectiveClinicId(ctx, {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
    });

    const member = await loadMemberContext(ctx, args.userId, clinicId);
    if (!member) {
      throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }

    requirePermission(
      member.permissions,
      PERMISSIONS.PATIENT_ATTACHMENTS_CREATE,
    );

    const patientAccessCtx = {
      db: ctx.db,
      clinicId,
      userId: args.userId,
      permissions: member.permissions,
      dentistId: member.dentistId,
    };

    await requireAccessiblePatient(patientAccessCtx, args.patientId);

    return { clinicId };
  },
});

export const requirePatientUpdateAccessForAction = internalQuery({
  args: {
    userId: v.id("users"),
    authSessionId: v.optional(v.union(v.id("authSessions"), v.null())),
    clinicIdArg: v.optional(v.id("clinics")),
    patientId: v.id("patients"),
  },
  returns: v.object({
    clinicId: v.id("clinics"),
  }),
  handler: async (ctx, args) => {
    const clinicId = await resolveEffectiveClinicId(ctx, {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
    });

    const member = await loadMemberContext(ctx, args.userId, clinicId);
    if (!member) {
      throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }

    requirePermission(member.permissions, PERMISSIONS.PATIENTS_UPDATE);

    const patientAccessCtx = {
      db: ctx.db,
      clinicId,
      userId: args.userId,
      permissions: member.permissions,
      dentistId: member.dentistId,
    };

    await requireAccessiblePatient(patientAccessCtx, args.patientId);

    return { clinicId };
  },
});

export const requireStockUploadAccess = internalQuery({
  args: {
    userId: v.id("users"),
    authSessionId: v.optional(v.union(v.id("authSessions"), v.null())),
    clinicIdArg: v.optional(v.id("clinics")),
  },
  returns: v.object({
    clinicId: v.id("clinics"),
  }),
  handler: async (ctx, args) => {
    const clinicId = await resolveEffectiveClinicId(ctx, {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
    });

    const member = await loadMemberContext(ctx, args.userId, clinicId);
    if (!member) {
      throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }

    const canCreate = member.permissions.has(PERMISSIONS.STOCK_CREATE);
    const canUpdate = member.permissions.has(PERMISSIONS.STOCK_UPDATE);
    const isOwner = member.isOwner;
    if (!isOwner && !canCreate && !canUpdate) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    return { clinicId };
  },
});
