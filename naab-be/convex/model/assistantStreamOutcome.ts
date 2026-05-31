type AssistantPromptLanguage = "ar" | "en";

export type AgentToolCallSummary = {
  toolName: string;
  ok: boolean;
  code?: string;
  patientName?: string;
  searchResultCount?: number;
};

export type AssistantStreamOutcome = {
  toolCalls: AgentToolCallSummary[];
};

type AgentStreamStep = {
  toolResults: Array<{
    toolName: string;
    output?: unknown;
    result?: unknown;
  }>;
};

type AgentToolPayload =
  | { ok: true; data?: unknown }
  | { ok: false; code?: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readToolResultOutput(toolResult: {
  output?: unknown;
  result?: unknown;
}): unknown {
  if (toolResult.output !== undefined) {
    return toolResult.output;
  }

  return toolResult.result;
}

function parseAgentToolPayload(output: unknown): AgentToolPayload | null {
  if (!isRecord(output) || typeof output.ok !== "boolean") {
    return null;
  }

  if (output.ok) {
    return { ok: true, data: output.data };
  }

  return {
    ok: false,
    code: typeof output.code === "string" ? output.code : undefined,
  };
}

function readSearchResultCount(data: unknown): number | undefined {
  if (!isRecord(data) || !Array.isArray(data.data)) {
    return undefined;
  }

  return data.data.length;
}

function readPatientName(data: unknown): string | undefined {
  if (!isRecord(data)) {
    return undefined;
  }

  if (typeof data.fullName === "string") {
    return data.fullName;
  }

  if (isRecord(data.data) && typeof data.data.fullName === "string") {
    return data.data.fullName;
  }

  return undefined;
}

function summarizeToolCall(
  toolName: string,
  payload: AgentToolPayload | null,
): AgentToolCallSummary {
  if (!payload) {
    return { toolName, ok: true };
  }

  if (!payload.ok) {
    return {
      toolName,
      ok: false,
      code: payload.code,
    };
  }

  return {
    toolName,
    ok: true,
    patientName: readPatientName(payload.data),
    searchResultCount: readSearchResultCount(payload.data),
  };
}

export function analyzeAssistantStreamSteps(
  steps: readonly AgentStreamStep[],
): AssistantStreamOutcome {
  const toolCalls: AgentToolCallSummary[] = [];

  for (const step of steps) {
    for (const toolResult of step.toolResults) {
      toolCalls.push(
        summarizeToolCall(
          toolResult.toolName,
          parseAgentToolPayload(readToolResultOutput(toolResult)),
        ),
      );
    }
  }

  return { toolCalls };
}

function localizeErrorCode(
  language: AssistantPromptLanguage,
  code: string | undefined,
): string | null {
  if (!code) {
    return null;
  }

  const messages: Record<string, { ar: string; en: string }> = {
    PATIENT_NOT_FOUND: {
      ar: "لم أجد المريض المطلوب.",
      en: "I couldn't find the requested patient.",
    },
    INSUFFICIENT_PERMISSIONS: {
      ar: "لا تملك صلاحية لتنفيذ هذا الطلب.",
      en: "You don't have permission to do this.",
    },
    NOT_A_CLINIC_MEMBER: {
      ar: "أنت لست عضواً في هذه العيادة.",
      en: "You are not a member of this clinic.",
    },
    PHONE_INVALID: {
      ar: "رقم الهاتف غير صالح.",
      en: "The phone number is invalid.",
    },
  };

  const message = messages[code];
  return message ? message[language] : null;
}

export function buildDeterministicAssistantReply(
  language: AssistantPromptLanguage,
  outcome: AssistantStreamOutcome,
): string {
  const { toolCalls } = outcome;

  if (toolCalls.length === 0) {
    return language === "ar"
      ? "لم أتمكن من تنفيذ هذا الطلب."
      : "I couldn't carry out this request.";
  }

  const failures = toolCalls.filter((toolCall) => !toolCall.ok);
  const successes = toolCalls.filter((toolCall) => toolCall.ok);

  if (failures.length > 0 && successes.length === 0) {
    const localized = localizeErrorCode(language, failures[0]?.code);
    if (localized) {
      return localized;
    }

    return language === "ar"
      ? "تعذّر تنفيذ الطلب."
      : "The request could not be completed.";
  }

  const updatePatient = successes.find(
    (toolCall) => toolCall.toolName === "updatePatient",
  );
  if (updatePatient) {
    if (updatePatient.patientName) {
      return language === "ar"
        ? `تم تحديث بيانات المريض ${updatePatient.patientName}.`
        : `Updated patient ${updatePatient.patientName}.`;
    }

    return language === "ar"
      ? "تم تحديث بيانات المريض."
      : "The patient record was updated.";
  }

  const createPatient = successes.find(
    (toolCall) => toolCall.toolName === "createPatient",
  );
  if (createPatient) {
    if (createPatient.patientName) {
      return language === "ar"
        ? `تم إنشاء المريض ${createPatient.patientName}.`
        : `Created patient ${createPatient.patientName}.`;
    }

    return language === "ar" ? "تم إنشاء المريض." : "The patient was created.";
  }

  const searchPatients = successes.find(
    (toolCall) => toolCall.toolName === "searchPatients",
  );
  if (searchPatients) {
    const count = searchPatients.searchResultCount ?? 0;
    if (count === 0) {
      return language === "ar"
        ? "لم أجد أي مريض مطابقاً."
        : "No matching patients were found.";
    }

    if (count === 1) {
      return language === "ar" ? "وُجد مريض واحد." : "Found 1 patient.";
    }

    return language === "ar"
      ? `وُجد ${count} مرضى.`
      : `Found ${count} patients.`;
  }

  if (failures.length > 0) {
    return language === "ar"
      ? "تعذّر إكمال جزء من الطلب."
      : "Part of the request could not be completed.";
  }

  return language === "ar" ? "تم تنفيذ الطلب." : "The request was completed.";
}

export function buildAssistantSummarySystemPrompt(
  language: AssistantPromptLanguage,
  baseInstructions: string,
  outcome: AssistantStreamOutcome,
): string {
  const languageInstruction =
    language === "ar" ? "Reply in Arabic." : "Reply in English.";

  return `${baseInstructions}

${languageInstruction}
If any tool result has ok: false, explain the failure clearly. Never claim success when tools failed or nothing useful happened.
If searchPatients returned zero results, say no matching patient was found.
If multiple patients matched, say how many were found.
Tool results for this request:
${JSON.stringify(outcome.toolCalls)}`;
}
