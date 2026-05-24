import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalQuery } from "../_generated/server";
import type { QueryCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import { PERMISSIONS, type PermissionString } from "../lib/rbac/constants";
import {
  loadMemberContext,
  type LoadedMemberContext,
} from "../model/authz/memberContext";
import {
  requireAccessiblePatient,
  type PatientAccessCtx,
} from "../model/authz/patients";
import { hasAnyPermissionValue } from "@naab/shared/rbac";
import { requirePermission } from "../model/authz/permissions";

type ActionScopeArgs = {
  userId: Id<"users">;
  authSessionId: Id<"authSessions"> | null | undefined;
  clinicIdArg: Id<"clinics"> | undefined;
};

const actionScopeArgsValidator = {
  userId: v.id("users"),
  authSessionId: v.optional(v.union(v.id("authSessions"), v.null())),
  clinicIdArg: v.optional(v.id("clinics")),
} as const;

async function resolveEffectiveClinicId(
  ctx: QueryCtx,
  args: ActionScopeArgs,
): Promise<Id<"clinics">> {
  const user = await ctx.db.get(args.userId);
  if (!user || user.archivedAt !== undefined) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  let clinicId = args.clinicIdArg ?? user.activeClinicId ?? undefined;

  if (args.authSessionId) {
    const session = await ctx.db.get(args.authSessionId);
    clinicId = session?.impersonatedActiveClinicId ?? clinicId;
  }

  if (!clinicId) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  return clinicId;
}

async function requireActionMember(
  ctx: QueryCtx,
  args: ActionScopeArgs,
): Promise<{ clinicId: Id<"clinics">; member: LoadedMemberContext }> {
  const clinicId = await resolveEffectiveClinicId(ctx, args);
  const member = await loadMemberContext(ctx, args.userId, clinicId);
  if (!member) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  return { clinicId, member };
}

function patientAccessCtx(
  ctx: QueryCtx,
  args: ActionScopeArgs,
  clinicId: Id<"clinics">,
  member: LoadedMemberContext,
): PatientAccessCtx {
  return {
    db: ctx.db,
    clinicId,
    userId: args.userId,
    permissions: member.permissions,
    dentistId: member.dentistId,
  };
}

export const requireClinicPermissionForAction = internalQuery({
  args: {
    ...actionScopeArgsValidator,
    permission: v.string(),
  },
  returns: v.object({
    clinicId: v.id("clinics"),
    isOwner: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const scope: ActionScopeArgs = {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
    };
    const { clinicId, member } = await requireActionMember(ctx, scope);
    requirePermission(member.permissions, args.permission as PermissionString);

    return { clinicId, isOwner: member.isOwner };
  },
});

async function requirePatientActionAccess(
  ctx: QueryCtx,
  args: ActionScopeArgs & {
    patientId: Id<"patients">;
    permission: PermissionString;
  },
): Promise<{ clinicId: Id<"clinics"> }> {
  const { clinicId, member } = await requireActionMember(ctx, args);
  requirePermission(member.permissions, args.permission);
  await requireAccessiblePatient(
    patientAccessCtx(ctx, args, clinicId, member),
    args.patientId,
  );

  return { clinicId };
}

export const requirePatientAttachmentCreateAccess = internalQuery({
  args: {
    ...actionScopeArgsValidator,
    patientId: v.id("patients"),
  },
  returns: v.object({ clinicId: v.id("clinics") }),
  handler: async (ctx, args) =>
    requirePatientActionAccess(ctx, {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
      patientId: args.patientId,
      permission: PERMISSIONS.PATIENT_ATTACHMENTS_CREATE,
    }),
});

export const requirePatientUpdateAccessForAction = internalQuery({
  args: {
    ...actionScopeArgsValidator,
    patientId: v.id("patients"),
  },
  returns: v.object({ clinicId: v.id("clinics") }),
  handler: async (ctx, args) =>
    requirePatientActionAccess(ctx, {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
      patientId: args.patientId,
      permission: PERMISSIONS.PATIENTS_UPDATE,
    }),
});

export const requireStockUploadAccess = internalQuery({
  args: actionScopeArgsValidator,
  returns: v.object({ clinicId: v.id("clinics") }),
  handler: async (ctx, args) => {
    const scope: ActionScopeArgs = {
      userId: args.userId,
      authSessionId: args.authSessionId,
      clinicIdArg: args.clinicIdArg,
    };
    const { clinicId, member } = await requireActionMember(ctx, scope);
    if (
      !hasAnyPermissionValue(member.permissions, [
        PERMISSIONS.STOCK_CREATE,
        PERMISSIONS.STOCK_UPDATE,
      ])
    ) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    return { clinicId };
  },
});
