import { api } from "../../../_generated/api";
import { PERMISSIONS } from "../../rbac/constants";
import {
  asConvexId,
  asEnum,
  asNumber,
  asObject,
  asOptionalConvexId,
  asOptionalString,
} from "./validate";
import type { AITool, AIToolOutcome } from "./types";

const PAYMENT_METHODS = ["cash", "card", "bank_transfer", "credit"] as const;

export const createInvoice: AITool = {
  name: "createInvoice",
  description:
    "Create (or recompute) an invoice for a visit or treatment plan. Requires confirmation in the UI before execution.",
  side: "write",
  requiredAnyPermission: [
    PERMISSIONS.MY_INVOICES_CREATE,
    PERMISSIONS.OTHER_INVOICES_CREATE,
  ],
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      visitId: { type: "string" },
      treatmentPlanId: { type: "string" },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    const visitId = asOptionalConvexId<"visits">(obj.visitId, "visitId");
    const treatmentPlanId = asOptionalConvexId<"treatmentPlans">(
      obj.treatmentPlanId,
      "treatmentPlanId",
    );
    if (!visitId && !treatmentPlanId) {
      throw new Error("Either visitId or treatmentPlanId must be provided");
    }
    return { visitId, treatmentPlanId };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as {
      visitId?: string;
      treatmentPlanId?: string;
    };
    const created = (await toolCtx.ctx.runMutation(api.invoices.create, {
      visitId: args.visitId as never,
      treatmentPlanId: args.treatmentPlanId as never,
    })) as { invoiceId?: string };
    return {
      ok: true,
      result: {
        data: created,
        summary: `Created invoice ${created?.invoiceId ?? "?"}`,
        entityType: "invoice",
        entityId: created?.invoiceId,
      },
    };
  },
};

export const recordPayment: AITool = {
  name: "recordPayment",
  description:
    "Record a patient payment against an invoice. Requires confirmation in the UI before execution.",
  side: "write",
  requiredAnyPermission: [PERMISSIONS.PAYMENTS_CREATE],
  parameters: {
    type: "object",
    required: ["invoiceId", "paidByPatientId", "amount", "method"],
    additionalProperties: false,
    properties: {
      invoiceId: { type: "string" },
      paidByPatientId: { type: "string" },
      amount: { type: "number", exclusiveMinimum: 0 },
      method: { type: "string", enum: PAYMENT_METHODS },
      notes: { type: "string", maxLength: 500 },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      invoiceId: asConvexId<"invoices">(obj.invoiceId, "invoiceId"),
      paidByPatientId: asConvexId<"patients">(
        obj.paidByPatientId,
        "paidByPatientId",
      ),
      amount: asNumber(obj.amount, "amount", { min: 0.01 }),
      method: asEnum(obj.method, "method", PAYMENT_METHODS),
      notes: asOptionalString(obj.notes, "notes", { maxLength: 500 }),
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as {
      invoiceId: string;
      paidByPatientId: string;
      amount: number;
      method: (typeof PAYMENT_METHODS)[number];
      notes?: string;
    };
    const result = await toolCtx.ctx.runMutation(api.payments.create, {
      invoiceId: args.invoiceId as never,
      paidByPatientId: args.paidByPatientId as never,
      amount: args.amount,
      method: args.method,
      notes: args.notes,
    });
    return {
      ok: true,
      result: {
        data: result,
        summary: `Recorded payment of ${args.amount} on invoice ${args.invoiceId}`,
        entityType: "payment",
        entityId: (result as { paymentId?: string } | null)?.paymentId,
      },
    };
  },
};

export const getPatientBalance: AITool = {
  name: "getPatientBalance",
  description:
    "Get a patient's current account balance and totals (invoiced, paid, unpaid).",
  side: "read",
  requiredAnyPermission: [PERMISSIONS.PATIENTS_READ],
  parameters: {
    type: "object",
    required: ["patientId"],
    additionalProperties: false,
    properties: {
      patientId: { type: "string" },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return { patientId: asConvexId<"patients">(obj.patientId, "patientId") };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as { patientId: string };
    const patient = (await toolCtx.ctx.runQuery(api.patients.get, {
      patientId: args.patientId as never,
    })) as unknown as Record<string, unknown> | null;
    if (!patient) {
      return {
        ok: false,
        failure: { errorCode: "PATIENT_NOT_FOUND", message: "Patient not found" },
      };
    }
    return {
      ok: true,
      result: {
        data: {
          patientId: args.patientId,
          balance: patient.balance,
          totalInvoiced: patient.totalInvoiced,
          totalPaid: patient.totalPaid,
          totalUnpaid: patient.totalUnpaid,
        },
        summary: `Patient balance: ${patient.balance}`,
        entityType: "patient",
        entityId: args.patientId,
      },
    };
  },
};

export const BILLING_TOOLS: readonly AITool[] = [
  createInvoice,
  recordPayment,
  getPatientBalance,
];
