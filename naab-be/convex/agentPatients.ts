import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { loadActionClinicContext } from "./internal/actionContext";
import { patientGenderValidator } from "./lib/clinical";
import { isAppError, type ErrorCode } from "./lib/errors";
import {
  createPatientRecord,
  getPatientRecord,
  getPatientSummary,
  updatePatientRecord,
} from "./patients";

const agentFailureValidator = v.object({
  ok: v.literal(false),
  code: v.string(),
});

const agentAccessArgs = {
  clinicId: v.id("clinics"),
  userId: v.id("users"),
  authSessionId: v.optional(v.union(v.id("authSessions"), v.null())),
};

const agentResultValidator = v.union(
  v.object({
    ok: v.literal(true),
    data: v.any(),
  }),
  agentFailureValidator,
);

function agentSuccess<T>(data: T) {
  return { ok: true as const, data };
}

function agentFailure(code: ErrorCode) {
  return { ok: false as const, code };
}

async function runAgentTool<T>(run: () => Promise<T>) {
  try {
    return agentSuccess(await run());
  } catch (error) {
    if (isAppError(error)) {
      return agentFailure(error.code);
    }
    throw error;
  }
}

async function loadAgentClinicCtx<TCtx extends Pick<QueryCtx | MutationCtx, "db">>(
  ctx: TCtx,
  args: {
    clinicId: Id<"clinics">;
    userId: Id<"users">;
    authSessionId?: Id<"authSessions"> | null;
  },
) {
  const actionCtx = await loadActionClinicContext(ctx, {
    userId: args.userId,
    authSessionId: args.authSessionId,
    clinicIdArg: args.clinicId,
  });

  return {
    ...ctx,
    ...actionCtx,
  };
}

export const searchPatients = internalQuery({
  args: {
    ...agentAccessArgs,
    search: v.optional(v.string()),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  returns: agentResultValidator,
  handler: async (
    ctx,
    args,
  ): Promise<
    | { ok: true; data: unknown }
    | { ok: false; code: string }
  > => {
    return await runAgentTool(async () => {
      const patientCtx = await loadAgentClinicCtx(ctx, args);
      return await getPatientSummary(patientCtx, args);
    });
  },
});

export const getPatient = internalQuery({
  args: {
    ...agentAccessArgs,
    patientId: v.id("patients"),
    currentTimestamp: v.optional(v.number()),
  },
  returns: agentResultValidator,
  handler: async (
    ctx,
    args,
  ): Promise<
    | { ok: true; data: unknown }
    | { ok: false; code: string }
  > => {
    return await runAgentTool(async () => {
      const patientCtx = await loadAgentClinicCtx(ctx, args);
      return await getPatientRecord(patientCtx, args);
    });
  },
});

export const createPatient = internalMutation({
  args: {
    ...agentAccessArgs,
    fullName: v.string(),
    customId: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    dateOfBirth: v.optional(v.string()),
    gender: v.optional(patientGenderValidator),
    isChild: v.optional(v.boolean()),
    address: v.optional(v.string()),
    city: v.optional(v.string()),
    state: v.optional(v.string()),
    postalCode: v.optional(v.string()),
    country: v.optional(v.string()),
    photoUrl: v.optional(v.string()),
    notes: v.optional(v.string()),
    familyId: v.optional(v.id("families")),
    primaryDentistId: v.optional(v.id("dentists")),
  },
  returns: agentResultValidator,
  handler: async (
    ctx,
    args,
  ): Promise<
    | { ok: true; data: unknown }
    | { ok: false; code: string }
  > => {
    return await runAgentTool(async () => {
      const patientCtx = await loadAgentClinicCtx(ctx, args);
      return await createPatientRecord(patientCtx, args);
    });
  },
});

export const updatePatient = internalMutation({
  args: {
    ...agentAccessArgs,
    patientId: v.id("patients"),
    fullName: v.optional(v.string()),
    customId: v.optional(v.union(v.string(), v.null())),
    phone: v.optional(v.union(v.string(), v.null())),
    email: v.optional(v.union(v.string(), v.null())),
    dateOfBirth: v.optional(v.union(v.string(), v.null())),
    gender: v.optional(v.union(patientGenderValidator, v.null())),
    isChild: v.optional(v.boolean()),
    address: v.optional(v.union(v.string(), v.null())),
    city: v.optional(v.union(v.string(), v.null())),
    state: v.optional(v.union(v.string(), v.null())),
    postalCode: v.optional(v.union(v.string(), v.null())),
    country: v.optional(v.union(v.string(), v.null())),
    photoUrl: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
    familyId: v.optional(v.union(v.id("families"), v.null())),
    primaryDentistId: v.optional(v.union(v.id("dentists"), v.null())),
  },
  returns: agentResultValidator,
  handler: async (
    ctx,
    args,
  ): Promise<
    | { ok: true; data: unknown }
    | { ok: false; code: string }
  > => {
    return await runAgentTool(async () => {
      const patientCtx = await loadAgentClinicCtx(ctx, args);
      return await updatePatientRecord(patientCtx, args);
    });
  },
});
