import { api } from "../../../_generated/api";
import { PERMISSIONS } from "../../rbac/constants";
import {
  asConvexId,
  asEnum,
  asObject,
  asOptionalConvexId,
  asOptionalNumber,
  asOptionalString,
} from "./validate";
import type { AITool, AIToolOutcome } from "./types";

export const scheduleVisit: AITool = {
  name: "scheduleVisit",
  description:
    "Schedule a new visit (appointment) for a patient. Requires confirmation in the UI before execution.",
  side: "write",
  requiredAnyPermission: [
    PERMISSIONS.MY_VISITS_CREATE,
    PERMISSIONS.OTHER_VISITS_CREATE,
  ],
  parameters: {
    type: "object",
    required: ["patientId", "branchId"],
    additionalProperties: false,
    properties: {
      patientId: { type: "string" },
      branchId: { type: "string" },
      dentistId: { type: "string" },
      title: { type: "string", maxLength: 200 },
      notes: { type: "string", maxLength: 2000 },
      scheduledAt: {
        type: "number",
        description: "Start time in unix milliseconds",
      },
      endTime: {
        type: "number",
        description: "End time in unix milliseconds",
      },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      patientId: asConvexId<"patients">(obj.patientId, "patientId"),
      branchId: asConvexId<"branches">(obj.branchId, "branchId"),
      dentistId: asOptionalConvexId<"dentists">(obj.dentistId, "dentistId"),
      title: asOptionalString(obj.title, "title", { maxLength: 200 }),
      notes: asOptionalString(obj.notes, "notes", { maxLength: 2000 }),
      scheduledAt: asOptionalNumber(obj.scheduledAt, "scheduledAt"),
      endTime: asOptionalNumber(obj.endTime, "endTime"),
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as Record<string, unknown> & {
      patientId: string;
      branchId: string;
    };
    const created = await toolCtx.ctx.runMutation(api.visits.create, {
      patientId: args.patientId as never,
      branchId: args.branchId,
      dentistId: args.dentistId as never,
      title: args.title as never,
      notes: args.notes as never,
      scheduledAt: args.scheduledAt as never,
      endTime: args.endTime as never,
      status: "scheduled" as const,
    } as never);
    const id =
      (created as { id?: string; _id?: string } | null)?.id ??
      (created as { _id?: string } | null)?._id;
    return {
      ok: true,
      result: {
        data: created,
        summary: `Scheduled visit for patient ${args.patientId}`,
        entityType: "visit",
        entityId: id,
      },
    };
  },
};

const VISIT_STATUS_OPTIONS = ["completed", "cancelled", "no_show"] as const;

export const updateVisitStatus: AITool = {
  name: "updateVisitStatus",
  description:
    "Update the status of an existing visit (completed, cancelled, no_show). Requires confirmation in the UI before execution.",
  side: "write",
  requiredAnyPermission: [
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE,
  ],
  parameters: {
    type: "object",
    required: ["visitId", "status"],
    additionalProperties: false,
    properties: {
      visitId: { type: "string" },
      status: { type: "string", enum: VISIT_STATUS_OPTIONS },
      cancellationReason: { type: "string", maxLength: 500 },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      visitId: asConvexId<"visits">(obj.visitId, "visitId"),
      status: asEnum(obj.status, "status", VISIT_STATUS_OPTIONS),
      cancellationReason: asOptionalString(
        obj.cancellationReason,
        "cancellationReason",
        { maxLength: 500 },
      ),
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as {
      visitId: string;
      status: (typeof VISIT_STATUS_OPTIONS)[number];
      cancellationReason?: string;
    };
    await toolCtx.ctx.runMutation(api.visits.updateStatus, {
      visitId: args.visitId as never,
      status: args.status,
      cancellationReason: args.cancellationReason,
    });
    return {
      ok: true,
      result: {
        data: { visitId: args.visitId, status: args.status },
        summary: `Visit ${args.visitId} marked ${args.status}`,
        entityType: "visit",
        entityId: args.visitId,
      },
    };
  },
};

export const listVisitsForPatient: AITool = {
  name: "listVisitsForPatient",
  description:
    "List recent visits for a patient (default: latest 20). Returns visit id, scheduled time, status, dentist, branch, and title.",
  side: "read",
  requiredAnyPermission: [
    PERMISSIONS.MY_VISITS_READ,
    PERMISSIONS.OTHER_VISITS_READ,
  ],
  parameters: {
    type: "object",
    required: ["patientId"],
    additionalProperties: false,
    properties: {
      patientId: { type: "string" },
      limit: { type: "integer", minimum: 1, maximum: 50, default: 20 },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      patientId: asConvexId<"patients">(obj.patientId, "patientId"),
      limit:
        asOptionalNumber(obj.limit, "limit", {
          min: 1,
          max: 50,
          integer: true,
          clamp: true,
        }) ?? 20,
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as { patientId: string; limit: number };
    const visits = (await toolCtx.ctx.runQuery(api.visits.listDetailed, {
      patientId: args.patientId as never,
      limit: args.limit,
    } as never)) as unknown;
    return {
      ok: true,
      result: {
        data: visits,
        summary: `Listed visits for patient ${args.patientId}`,
        entityType: "patient",
        entityId: args.patientId,
      },
    };
  },
};

export const VISIT_TOOLS: readonly AITool[] = [
  scheduleVisit,
  updateVisitStatus,
  listVisitsForPatient,
];
