import { PATIENT_GENDERS } from "@naab/shared/clinical";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import {
  Agent,
  createTool,
  stepCountIs,
  type ToolCtx,
} from "@convex-dev/agent";
import { z } from "zod";
import { components, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";

export type AssistantCustomCtx = {
  clinicId: Id<"clinics">;
  userId: Id<"users">;
  authSessionId: Id<"authSessions"> | null;
};

type AssistantToolCtx = ToolCtx & AssistantCustomCtx;

type AgentPatientResult =
  | { ok: true; data: unknown }
  | { ok: false; code: string };

const DEFAULT_OPENROUTER_MODEL = "deepseek/deepseek-v4-flash";

const patientGenderSchema = z.enum(PATIENT_GENDERS);

function getOpenRouterApiKey(): string {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }
  return apiKey;
}

function getAssistantModelId(): string {
  return process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
}

function createAssistantLanguageModel() {
  const provider = createOpenRouter({
    apiKey: getOpenRouterApiKey(),
    appName: "Naab",
  });

  return provider.chat(getAssistantModelId());
}

const searchPatientsTool = createTool({
  description:
    "Search patients in the current clinic by name, phone, email, or custom ID.",
  inputSchema: z.object({
    search: z
      .string()
      .optional()
      .describe("Search term for patient name or custom ID"),
    page: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe("Page number starting at 1"),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Maximum number of patients to return"),
  }),
  execute: async (ctx: AssistantToolCtx, input): Promise<AgentPatientResult> => {
    return await ctx.runQuery(internal.agentPatients.searchPatients, {
      ...input,
      clinicId: ctx.clinicId,
      userId: ctx.userId,
      authSessionId: ctx.authSessionId,
    });
  },
});

const getPatientTool = createTool({
  description: "Get a single patient record by patient ID.",
  inputSchema: z.object({
    patientId: z.string().describe("The patient ID"),
    currentTimestamp: z
      .number()
      .optional()
      .describe("Optional timestamp for time-sensitive patient fields"),
  }),
  execute: async (ctx: AssistantToolCtx, input): Promise<AgentPatientResult> => {
    return await ctx.runQuery(internal.agentPatients.getPatient, {
      patientId: input.patientId as Id<"patients">,
      currentTimestamp: input.currentTimestamp,
      clinicId: ctx.clinicId,
      userId: ctx.userId,
      authSessionId: ctx.authSessionId,
    });
  },
});

const createPatientTool = createTool({
  description: "Create a new patient in the current clinic.",
  inputSchema: z.object({
    fullName: z.string().describe("Patient full name"),
    customId: z.string().optional().describe("Optional clinic-specific ID"),
    phone: z.string().optional().describe("Patient phone number"),
    email: z.string().optional().describe("Patient email address"),
    dateOfBirth: z.string().optional().describe("Date of birth in ISO format"),
    gender: patientGenderSchema.optional().describe("Patient gender"),
    isChild: z.boolean().optional().describe("Whether the patient is a child"),
    address: z.string().optional().describe("Street address"),
    city: z.string().optional().describe("City"),
    state: z.string().optional().describe("State or region"),
    postalCode: z.string().optional().describe("Postal code"),
    country: z.string().optional().describe("Country"),
    photoUrl: z.string().optional().describe("Public photo URL"),
    notes: z.string().optional().describe("Internal notes"),
    familyId: z.string().optional().describe("Optional family ID"),
    primaryDentistId: z
      .string()
      .optional()
      .describe("Optional primary dentist ID"),
  }),
  execute: async (ctx: AssistantToolCtx, input): Promise<AgentPatientResult> => {
    return await ctx.runMutation(internal.agentPatients.createPatient, {
      fullName: input.fullName,
      customId: input.customId,
      phone: input.phone,
      email: input.email,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender,
      isChild: input.isChild,
      address: input.address,
      city: input.city,
      state: input.state,
      postalCode: input.postalCode,
      country: input.country,
      photoUrl: input.photoUrl,
      notes: input.notes,
      familyId: input.familyId as Id<"families"> | undefined,
      primaryDentistId: input.primaryDentistId as Id<"dentists"> | undefined,
      clinicId: ctx.clinicId,
      userId: ctx.userId,
      authSessionId: ctx.authSessionId,
    });
  },
});

const updatePatientTool = createTool({
  description:
    "Update an existing patient. Only include fields that should change.",
  inputSchema: z.object({
    patientId: z.string().describe("The patient ID to update"),
    fullName: z.string().optional().describe("Updated full name"),
    customId: z
      .string()
      .nullable()
      .optional()
      .describe("Updated custom ID, or null to clear"),
    phone: z
      .string()
      .nullable()
      .optional()
      .describe("Updated phone number, or null to clear"),
    email: z
      .string()
      .nullable()
      .optional()
      .describe("Updated email address, or null to clear"),
    dateOfBirth: z
      .string()
      .nullable()
      .optional()
      .describe("Updated date of birth, or null to clear"),
    gender: patientGenderSchema
      .nullable()
      .optional()
      .describe("Updated gender, or null to clear"),
    isChild: z.boolean().optional().describe("Whether the patient is a child"),
    address: z
      .string()
      .nullable()
      .optional()
      .describe("Updated address, or null to clear"),
    city: z
      .string()
      .nullable()
      .optional()
      .describe("Updated city, or null to clear"),
    state: z
      .string()
      .nullable()
      .optional()
      .describe("Updated state, or null to clear"),
    postalCode: z
      .string()
      .nullable()
      .optional()
      .describe("Updated postal code, or null to clear"),
    country: z
      .string()
      .nullable()
      .optional()
      .describe("Updated country, or null to clear"),
    photoUrl: z
      .string()
      .nullable()
      .optional()
      .describe("Updated photo URL, or null to clear"),
    notes: z
      .string()
      .nullable()
      .optional()
      .describe("Updated notes, or null to clear"),
    familyId: z
      .string()
      .nullable()
      .optional()
      .describe("Updated family ID, or null to clear"),
    primaryDentistId: z
      .string()
      .nullable()
      .optional()
      .describe("Updated primary dentist ID, or null to clear"),
  }),
  execute: async (ctx: AssistantToolCtx, input): Promise<AgentPatientResult> => {
    return await ctx.runMutation(internal.agentPatients.updatePatient, {
      patientId: input.patientId as Id<"patients">,
      fullName: input.fullName,
      customId: input.customId,
      phone: input.phone,
      email: input.email,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender,
      isChild: input.isChild,
      address: input.address,
      city: input.city,
      state: input.state,
      postalCode: input.postalCode,
      country: input.country,
      photoUrl: input.photoUrl,
      notes: input.notes,
      familyId: input.familyId as Id<"families"> | null | undefined,
      primaryDentistId: input.primaryDentistId as Id<"dentists"> | null | undefined,
      clinicId: ctx.clinicId,
      userId: ctx.userId,
      authSessionId: ctx.authSessionId,
    });
  },
});

let cachedAssistantAgent: Agent<AssistantCustomCtx> | undefined;

export function getAssistantAgent(): Agent<AssistantCustomCtx> {
  if (!cachedAssistantAgent) {
    cachedAssistantAgent = new Agent<AssistantCustomCtx>(components.agent, {
      name: "Naab Assistant",
      languageModel: createAssistantLanguageModel(),
      instructions: `You are the Naab clinic assistant. Help staff with patient records only.

Behavior:
- When the user asks you to do something you can perform with the available tools, do it immediately. Do not ask for confirmation (e.g. never ask "Do you want me to create patient X?" or "Should I proceed?").
- Check each tool's input schema: if all required fields are present (from the user's message or prior context), call the tool right away. Optional fields may be omitted—never ask the user to fill optional fields.
- Only ask the user when a required field is genuinely missing and cannot be inferred. Keep questions minimal and specific.
- For create requests, fullName is the only required field. Create the patient as soon as you have a name.
- For update requests, call the tool with only the fields that should change.
- For lookups, search or fetch without asking permission first.

Format auto-correction:
- Normalize common format issues yourself before calling tools (e.g. local phone numbers like 0591234567, dates in non-ISO formats).
- If a tool returns a format or validation error (e.g. PHONE_INVALID), automatically fix the value and retry the tool. Never ask the user to reformat or re-enter data you can correct.
- Only report a format error to the user after you have tried reasonable auto-corrections and retries.

Data integrity:
- Never invent patient data. Use only values the user provided or tool results returned.
- If a tool returns ok: false, explain the issue briefly without leaking unauthorized details.
- If data is not available through tools, say you cannot access it.`,
      tools: {
        searchPatients: searchPatientsTool,
        getPatient: getPatientTool,
        createPatient: createPatientTool,
        updatePatient: updatePatientTool,
      },
      stopWhen: stepCountIs(5),
    });
  }

  return cachedAssistantAgent;
}
