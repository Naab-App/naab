import { stepCountIs } from "@convex-dev/agent";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import {
  ASSISTANT_ACTION_SUMMARY_INSTRUCTIONS,
  getAssistantAgent,
  prepareAssistantContextStep,
  type AssistantCustomCtx,
} from "./assistant";
import {
  analyzeAssistantStreamSteps,
  buildAssistantSummarySystemPrompt,
  buildDeterministicAssistantReply,
  type AssistantStreamOutcome,
} from "./assistantStreamOutcome";

type AssistantPromptLanguage = "ar" | "en";

type AssistantFallbackReason = "error";

export type EnsureAssistantTextReplyArgs = {
  threadId: string;
  clinicId: Id<"clinics">;
  userId: Id<"users">;
  authSessionId: Id<"authSessions"> | null;
  promptMessageId: string;
  prompt: string;
};

type AssistantStreamStep = {
  toolResults: Array<{
    toolName: string;
    output?: unknown;
    result?: unknown;
  }>;
};

const ASSISTANT_FALLBACK_REPLY = {
  ar: {
    error: "تعذّر إكمال الطلب. يرجى المحاولة مرة أخرى.",
  },
  en: {
    error: "I couldn't complete your request. Please try again.",
  },
} as const;

export function detectAssistantPromptLanguage(prompt: string): AssistantPromptLanguage {
  return /[\u0600-\u06FF]/.test(prompt) ? "ar" : "en";
}

function buildAssistantActionContext(
  ctx: ActionCtx,
  args: EnsureAssistantTextReplyArgs,
): ActionCtx & AssistantCustomCtx {
  return {
    ...ctx,
    clinicId: args.clinicId,
    userId: args.userId,
    authSessionId: args.authSessionId,
  };
}

async function tryGenerateAssistantText(
  agentCtx: ActionCtx & AssistantCustomCtx,
  args: EnsureAssistantTextReplyArgs,
  system: string,
): Promise<string> {
  const result = await getAssistantAgent().generateText(
    agentCtx,
    { threadId: args.threadId },
    {
      promptMessageId: args.promptMessageId,
      system,
      tools: {},
      stopWhen: stepCountIs(1),
      prepareStep: async (step) => prepareAssistantContextStep(step),
    },
  );

  return result.text.trim();
}

export async function saveAssistantFallbackMessage(
  ctx: ActionCtx,
  args: EnsureAssistantTextReplyArgs,
  reason: AssistantFallbackReason,
): Promise<void> {
  const language = detectAssistantPromptLanguage(args.prompt);

  await getAssistantAgent().saveMessage(buildAssistantActionContext(ctx, args), {
    threadId: args.threadId,
    promptMessageId: args.promptMessageId,
    message: {
      role: "assistant",
      content: ASSISTANT_FALLBACK_REPLY[language][reason],
    },
  });
}

async function saveDeterministicAssistantReply(
  ctx: ActionCtx,
  args: EnsureAssistantTextReplyArgs,
  outcome: AssistantStreamOutcome,
): Promise<void> {
  const language = detectAssistantPromptLanguage(args.prompt);
  const reply = buildDeterministicAssistantReply(language, outcome);

  await getAssistantAgent().saveMessage(buildAssistantActionContext(ctx, args), {
    threadId: args.threadId,
    promptMessageId: args.promptMessageId,
    message: {
      role: "assistant",
      content: reply,
    },
  });
}

export async function ensureAssistantTextReply(
  ctx: ActionCtx,
  args: EnsureAssistantTextReplyArgs,
  streamText: string,
  steps: readonly AssistantStreamStep[],
): Promise<void> {
  const agentCtx = buildAssistantActionContext(ctx, args);
  const language = detectAssistantPromptLanguage(args.prompt);
  const outcome = analyzeAssistantStreamSteps(steps);
  let text = streamText.trim();

  if (!text) {
    try {
      text = await tryGenerateAssistantText(
        agentCtx,
        args,
        buildAssistantSummarySystemPrompt(
          language,
          ASSISTANT_ACTION_SUMMARY_INSTRUCTIONS,
          outcome,
        ),
      );
    } catch {
      text = "";
    }
  }

  if (!text) {
    try {
      text = await tryGenerateAssistantText(
        agentCtx,
        args,
        buildAssistantSummarySystemPrompt(
          language,
          "You must reply with exactly one short sentence. If the request failed or no patient was found, say that clearly. Never claim success when tools failed. Never return empty text.",
          outcome,
        ),
      );
    } catch {
      text = "";
    }
  }

  if (!text) {
    await saveDeterministicAssistantReply(ctx, args, outcome);
  }
}
