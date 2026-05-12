import { api } from "../../../_generated/api";
import { PERMISSIONS } from "../../rbac/constants";
import {
  asConvexId,
  asObject,
  asOptionalEnum,
  asOptionalNumber,
  asOptionalString,
  asString,
} from "./validate";
import type { AITool, AIToolContext, AIToolOutcome } from "./types";

export const searchPatients: AITool = {
  name: "searchPatients",
  description:
    "List/search patients in the active clinic. Pass `query` (name/phone/email/custom id) to filter; pass empty string \"\" to list the most recent patients. Use this whenever the user asks to count, list, or look up patients. Returns up to `limit` matches (max 25) with id, name, phone, family, primary dentist, and balance summary.",
  side: "read",
  requiredAnyPermission: [PERMISSIONS.PATIENTS_READ],
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      query: { type: "string", description: "Free-text search term" },
      limit: { type: "integer", minimum: 1, maximum: 25, default: 10 },
      includeInactive: { type: "boolean", default: false },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      query: asOptionalString(obj.query, "query", { maxLength: 200 }) ?? "",
      limit: asOptionalNumber(obj.limit, "limit", {
        min: 1,
        max: 25,
        integer: true,
        clamp: true,
      }) ?? 10,
      includeInactive: obj.includeInactive === true,
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as {
      query: string;
      limit: number;
      includeInactive: boolean;
    };
    const raw = await toolCtx.ctx.runQuery(api.patients.list, {
      search: args.query || undefined,
      limit: args.limit,
      page: 1,
      includeInactive: args.includeInactive,
    });
    const result = raw as unknown as {
      data: Array<Record<string, unknown>>;
      meta: { totalCount?: number };
    };

    return {
      ok: true,
      result: {
        data: {
          totalMatched: result.meta?.totalCount ?? result.data.length,
          patients: result.data.map(slimPatient),
        },
        summary: `Found ${result.data.length} patients`,
      },
    };
  },
};

export const getPatient: AITool = {
  name: "getPatient",
  description:
    "Fetch a single patient by id with full profile and balance summary.",
  side: "read",
  requiredAnyPermission: [PERMISSIONS.PATIENTS_READ],
  parameters: {
    type: "object",
    required: ["patientId"],
    additionalProperties: false,
    properties: {
      patientId: { type: "string", description: "Patient id" },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return { patientId: asConvexId<"patients">(obj.patientId, "patientId") };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as { patientId: string };
    const patient = await toolCtx.ctx.runQuery(api.patients.get, {
      patientId: args.patientId as never,
    });
    if (!patient) {
      return {
        ok: false,
        failure: { errorCode: "PATIENT_NOT_FOUND", message: "Patient not found" },
      };
    }
    return {
      ok: true,
      result: {
        data: slimPatient(patient as unknown as Record<string, unknown>),
        entityType: "patient",
        entityId: args.patientId,
      },
    };
  },
};

export const createPatient: AITool = {
  name: "createPatient",
  description:
    "Create a new patient in the active clinic. Requires confirmation in the UI before execution.",
  side: "write",
  requiredAnyPermission: [PERMISSIONS.PATIENTS_CREATE],
  parameters: {
    type: "object",
    required: ["fullName"],
    additionalProperties: false,
    properties: {
      fullName: { type: "string", minLength: 1, maxLength: 200 },
      phone: { type: "string" },
      email: { type: "string" },
      dateOfBirth: {
        type: "string",
        description: "ISO date YYYY-MM-DD",
      },
      gender: { type: "string", enum: ["male", "female", "other"] },
      isChild: { type: "boolean" },
      address: { type: "string" },
      city: { type: "string" },
      notes: { type: "string", maxLength: 2000 },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      fullName: asString(obj.fullName, "fullName", { minLength: 1, maxLength: 200 }),
      phone: asOptionalString(obj.phone, "phone", { maxLength: 50 }),
      email: asOptionalString(obj.email, "email", { maxLength: 320 }),
      dateOfBirth: asOptionalString(obj.dateOfBirth, "dateOfBirth", {
        maxLength: 10,
      }),
      gender: asOptionalEnum(obj.gender, "gender", ["male", "female", "other"]),
      isChild: obj.isChild === true ? true : undefined,
      address: asOptionalString(obj.address, "address", { maxLength: 500 }),
      city: asOptionalString(obj.city, "city", { maxLength: 200 }),
      notes: asOptionalString(obj.notes, "notes", { maxLength: 2000 }),
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as {
      fullName: string;
      phone?: string;
      email?: string;
      dateOfBirth?: string;
      gender?: "male" | "female" | "other";
      isChild?: boolean;
      address?: string;
      city?: string;
      notes?: string;
    };
    const createdRaw = await toolCtx.ctx.runMutation(
      api.patients.create,
      args as never,
    );
    const created = createdRaw as unknown as
      | (Record<string, unknown> & { id?: string; _id?: string })
      | null;
    const id = (created?.id ?? created?._id) as string | undefined;
    return {
      ok: true,
      result: {
        data: created ? slimPatient(created) : null,
        summary: `Created patient "${args.fullName}"`,
        entityType: "patient",
        entityId: id,
      },
    };
  },
};

export const updatePatient: AITool = {
  name: "updatePatient",
  description:
    "Update a patient's profile fields. Requires confirmation in the UI before execution.",
  side: "write",
  requiredAnyPermission: [PERMISSIONS.PATIENTS_UPDATE],
  parameters: {
    type: "object",
    required: ["patientId"],
    additionalProperties: false,
    properties: {
      patientId: { type: "string" },
      fullName: { type: "string" },
      phone: { type: "string" },
      email: { type: "string" },
      address: { type: "string" },
      city: { type: "string" },
      notes: { type: "string" },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      patientId: asConvexId<"patients">(obj.patientId, "patientId"),
      fullName: asOptionalString(obj.fullName, "fullName", { maxLength: 200 }),
      phone: asOptionalString(obj.phone, "phone", { maxLength: 50 }),
      email: asOptionalString(obj.email, "email", { maxLength: 320 }),
      address: asOptionalString(obj.address, "address", { maxLength: 500 }),
      city: asOptionalString(obj.city, "city", { maxLength: 200 }),
      notes: asOptionalString(obj.notes, "notes", { maxLength: 2000 }),
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as { patientId: string } & Record<string, unknown>;
    const { patientId, ...rest } = args;
    const updated = await toolCtx.ctx.runMutation(api.patients.update, {
      patientId: patientId as never,
      ...rest,
    } as never);
    return {
      ok: true,
      result: {
        data: updated
          ? slimPatient(updated as unknown as Record<string, unknown>)
          : null,
        summary: `Updated patient ${patientId}`,
        entityType: "patient",
        entityId: patientId,
      },
    };
  },
};

export const archivePatient: AITool = {
  name: "archivePatient",
  description:
    "Archive (soft-delete) a patient. Destructive action; requires the user to type a confirmation phrase.",
  side: "destructive",
  requiredAnyPermission: [PERMISSIONS.PATIENTS_DELETE],
  parameters: {
    type: "object",
    required: ["patientId"],
    additionalProperties: false,
    properties: {
      patientId: { type: "string" },
      reason: { type: "string", maxLength: 500 },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      patientId: asConvexId<"patients">(obj.patientId, "patientId"),
      reason: asOptionalString(obj.reason, "reason", { maxLength: 500 }),
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as { patientId: string; reason?: string };
    await toolCtx.ctx.runMutation(api.patients.remove, {
      patientId: args.patientId as never,
    });
    return {
      ok: true,
      result: {
        data: { archived: true, patientId: args.patientId },
        summary: `Archived patient ${args.patientId}`,
        entityType: "patient",
        entityId: args.patientId,
      },
    };
  },
};

function slimPatient(p: Record<string, unknown>): Record<string, unknown> {
  return {
    id: p.id ?? p._id,
    fullName: p.fullName,
    customId: p.customId,
    phone: p.phone,
    email: p.email,
    gender: p.gender,
    isChild: p.isChild,
    familyId: p.familyId,
    primaryDentistId: p.primaryDentistId,
    balance: p.balance,
    totalInvoiced: p.totalInvoiced,
    totalPaid: p.totalPaid,
    totalUnpaid: p.totalUnpaid,
    visitCount: p.visitCount,
    lastVisitAt: p.lastVisitAt,
    isActive: p.isActive,
  };
}

export const PATIENT_TOOLS: readonly AITool[] = [
  searchPatients,
  getPatient,
  createPatient,
  updatePatient,
  archivePatient,
];

// Re-export for registry typing convenience.
export type { AITool, AIToolContext };
