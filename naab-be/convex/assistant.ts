import { listUIMessages, syncStreams, vStreamArgs } from "@convex-dev/agent";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateText } from "ai";
import type { LanguageModelUsage, ProviderMetadata } from "ai";
import { getAuthSessionId } from "@convex-dev/auth/server";
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import {
  activeClinicMutation,
  activeClinicQuery,
  type ActiveClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { now } from "./model/clinical/common";
import {
  getAssistantAgent,
  prepareAssistantContextStep,
} from "./model/assistant";
import {
  ensureAssistantTextReply,
  saveAssistantFallbackMessage,
} from "./model/assistantReply";
import {
  getClinicAiCreditSnapshot,
  releaseAiCreditReservation as releaseAiCreditReservationInModel,
  reserveAiCredits,
  settleAiCredits,
} from "./model/clinicAiCredits";

type AssistantErrorContext = {
  threadId?: string;
  clinicId?: Id<"clinics">;
  userId?: Id<"users">;
  promptMessageId?: string;
};

const assistantThreadSummaryValidator = v.object({
  _id: v.id("assistantThreads"),
  _creationTime: v.number(),
  threadId: v.string(),
  userId: v.id("users"),
  clinicId: v.id("clinics"),
  title: v.optional(v.string()),
  createdAt: v.number(),
  updatedAt: v.number(),
});
const THREAD_TITLE_OPENROUTER_MODEL = "google/gemini-3.1-flash-lite";
const MAX_THREAD_TITLE_LENGTH = 80;

function getOpenRouterApiKey(): string {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  return apiKey;
}

function createThreadTitleModel() {
  const provider = createOpenRouter({
    apiKey: getOpenRouterApiKey(),
    appName: "Naab",
  });

  return provider.chat(THREAD_TITLE_OPENROUTER_MODEL);
}

function cleanGeneratedThreadTitle(title: string): string | null {
  const cleaned = title
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return null;
  }

  return cleaned.length > MAX_THREAD_TITLE_LENGTH
    ? cleaned.slice(0, MAX_THREAD_TITLE_LENGTH).trim()
    : cleaned;
}

function serializeAssistantError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return { message: String(error) };
}

function logAssistantError(
  operation: string,
  stage: string,
  error: unknown,
  context: AssistantErrorContext,
) {
  console.error(`[assistant.${operation}] ${stage} failed`, {
    ...context,
    error: serializeAssistantError(error),
  });
}

async function requireAssistantThreadAccess(
  ctx: Pick<ActiveClinicQueryCtx, "db" | "userId" | "clinicId">,
  threadId: string,
): Promise<Doc<"assistantThreads">> {
  const thread = await ctx.db
    .query("assistantThreads")
    .withIndex("by_thread", (q) => q.eq("threadId", threadId))
    .unique();

  if (
    !thread ||
    thread.userId !== ctx.userId ||
    thread.clinicId !== ctx.clinicId
  ) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  return thread;
}

export const requireThreadAccess = internalQuery({
  args: {
    threadId: v.string(),
    userId: v.id("users"),
    clinicId: v.id("clinics"),
  },
  returns: v.object({
    assistantThreadId: v.id("assistantThreads"),
  }),
  handler: async (ctx, args) => {
    const thread = await ctx.db
      .query("assistantThreads")
      .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
      .unique();

    if (
      !thread ||
      thread.userId !== args.userId ||
      thread.clinicId !== args.clinicId
    ) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    return { assistantThreadId: thread._id };
  },
});

export const createThread = activeClinicMutation({
  args: {
    title: v.optional(v.string()),
  },
  returns: v.object({
    threadId: v.string(),
  }),
  handler: async (ctx, args) => {
    const { threadId } = await getAssistantAgent().createThread(ctx, {
      userId: ctx.userId,
      title: args.title,
    });
    const timestamp = now();

    await ctx.db.insert("assistantThreads", {
      threadId,
      userId: ctx.userId,
      clinicId: ctx.clinicId,
      title: args.title,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    return { threadId };
  },
});

export const listThreads = activeClinicQuery({
  args: {},
  returns: v.array(assistantThreadSummaryValidator),
  handler: async (ctx) => {
    return await ctx.db
      .query("assistantThreads")
      .withIndex("by_user_clinic_updated", (q) =>
        q.eq("userId", ctx.userId).eq("clinicId", ctx.clinicId),
      )
      .order("desc")
      .collect();
  },
});

export const listMessages = activeClinicQuery({
  args: {
    threadId: v.string(),
    paginationOpts: paginationOptsValidator,
    streamArgs: vStreamArgs,
  },
  handler: async (ctx, args) => {
    await requireAssistantThreadAccess(ctx, args.threadId);

    const paginated = await listUIMessages(ctx, components.agent, args);
    const streams = await syncStreams(ctx, components.agent, args);

    return { ...paginated, streams };
  },
});

export const getClinicAiCredits = activeClinicQuery({
  args: {
    currentTimestamp: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await getClinicAiCreditSnapshot(
      ctx,
      ctx.clinicId,
      args.currentTimestamp ?? now(),
    );
  },
});

export const saveGeneratedThreadTitle = internalMutation({
  args: {
    assistantThreadId: v.id("assistantThreads"),
    threadId: v.string(),
    userId: v.id("users"),
    clinicId: v.id("clinics"),
    title: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const thread = await ctx.db.get(args.assistantThreadId);
    if (
      !thread ||
      thread.threadId !== args.threadId ||
      thread.userId !== args.userId ||
      thread.clinicId !== args.clinicId ||
      thread.title
    ) {
      return null;
    }

    await ctx.db.patch(thread._id, {
      title: args.title,
      updatedAt: now(),
    });

    return null;
  },
});

export const generateThreadTitle = internalAction({
  args: {
    assistantThreadId: v.id("assistantThreads"),
    threadId: v.string(),
    userId: v.id("users"),
    clinicId: v.id("clinics"),
    prompt: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    let stage = "generateTitle";

    try {
      const result = await generateText({
        model: createThreadTitleModel(),
        system:
          "Generate a short chat title from the user's first message. Use 3 to 6 words. Match the user's language. Return only the title, with no quotes and no punctuation at the end.",
        prompt: args.prompt,
        maxOutputTokens: 32,
        temperature: 0.2,
      });
      const title = cleanGeneratedThreadTitle(result.text);
      if (!title) {
        return null;
      }

      stage = "saveTitle";
      await ctx.runMutation(internal.assistant.saveGeneratedThreadTitle, {
        assistantThreadId: args.assistantThreadId,
        threadId: args.threadId,
        userId: args.userId,
        clinicId: args.clinicId,
        title,
      });

      return null;
    } catch (error) {
      logAssistantError("generateThreadTitle", stage, error, {
        threadId: args.threadId,
        clinicId: args.clinicId,
        userId: args.userId,
      });

      return null;
    }
  },
});

export const sendMessage = activeClinicMutation({
  args: {
    threadId: v.string(),
    prompt: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    let stage = "requireThreadAccess";
    let reservationLedgerId: Id<"clinicAiUsageLedger"> | null = null;

    try {
      const thread = await requireAssistantThreadAccess(ctx, args.threadId);

      stage = "reserveAiCredits";
      const timestamp = now();
      const reservation = await reserveAiCredits(ctx, {
        clinicId: ctx.clinicId,
        userId: ctx.userId,
        threadId: args.threadId,
        feature: "assistant_chat",
        idempotencyKey: `assistant_chat:${args.threadId}:${ctx.userId}:${timestamp}`,
        timestamp,
      });
      reservationLedgerId = reservation._id;

      stage = "saveMessage";
      const { messageId } = await getAssistantAgent().saveMessage(ctx, {
        threadId: args.threadId,
        prompt: args.prompt,
        userId: ctx.userId,
        skipEmbeddings: true,
      });

      if (!thread.title) {
        stage = "scheduleTitle";
        await ctx.scheduler.runAfter(
          0,
          internal.assistant.generateThreadTitle,
          {
            assistantThreadId: thread._id,
            threadId: args.threadId,
            clinicId: ctx.clinicId,
            userId: ctx.userId,
            prompt: args.prompt,
          },
        );
      }

      stage = "scheduleStream";
      const authSessionId = await getAuthSessionId(ctx);
      await ctx.scheduler.runAfter(
        0,
        internal.assistant.streamAssistantResponse,
        {
          threadId: args.threadId,
          clinicId: ctx.clinicId,
          userId: ctx.userId,
          authSessionId: authSessionId ?? null,
          promptMessageId: messageId,
          prompt: args.prompt,
          creditReservationLedgerId: reservationLedgerId,
        },
      );

      stage = "updateThread";
      await ctx.db.patch(thread._id, {
        updatedAt: now(),
      });

      return null;
    } catch (error) {
      if (reservationLedgerId !== null) {
        try {
          await releaseAiCreditReservationInModel(ctx, {
            reservationLedgerId,
            reason: "reservation_failed",
            timestamp: now(),
          });
        } catch (releaseError) {
          logAssistantError("sendMessage", "releaseReservation", releaseError, {
            threadId: args.threadId,
            clinicId: ctx.clinicId,
            userId: ctx.userId,
          });
        }
      }

      logAssistantError("sendMessage", stage, error, {
        threadId: args.threadId,
        clinicId: ctx.clinicId,
        userId: ctx.userId,
      });
      throw error;
    }
  },
});

export const streamAssistantResponse = internalAction({
  args: {
    threadId: v.string(),
    clinicId: v.id("clinics"),
    userId: v.id("users"),
    authSessionId: v.union(v.id("authSessions"), v.null()),
    promptMessageId: v.string(),
    prompt: v.string(),
    creditReservationLedgerId: v.id("clinicAiUsageLedger"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    let stage = "streamText";

    try {
      const result = await getAssistantAgent().streamText(
        {
          ...ctx,
          clinicId: args.clinicId,
          userId: args.userId,
          authSessionId: args.authSessionId,
        },
        { threadId: args.threadId },
        {
          promptMessageId: args.promptMessageId,
          prepareStep: async (step) => prepareAssistantContextStep(step),
        },
        {
          saveStreamDeltas: { chunking: "word", throttleMs: 100 },
          usageHandler: async (usageCtx, usageArgs) => {
            await usageCtx.runMutation(internal.assistant.recordAiCreditUsage, {
              reservationLedgerId: args.creditReservationLedgerId,
              usage: usageArgs.usage,
              providerMetadata: usageArgs.providerMetadata,
              model: usageArgs.model,
              provider: usageArgs.provider,
              timestamp: Date.now(),
            });
          },
        },
      );

      stage = "consumeStream";
      await result.consumeStream();

      stage = "ensureAssistantTextReply";
      await ensureAssistantTextReply(
        ctx,
        args,
        await result.text,
        await result.steps,
      );

      stage = "releaseCreditReservation";
      await ctx.runMutation(internal.assistant.releaseAiCreditReservation, {
        reservationLedgerId: args.creditReservationLedgerId,
        reason: "completed",
        timestamp: Date.now(),
      });

      return null;
    } catch (error) {
      logAssistantError("streamAssistantResponse", stage, error, {
        threadId: args.threadId,
        clinicId: args.clinicId,
        userId: args.userId,
        promptMessageId: args.promptMessageId,
      });

      stage = "releaseCreditReservation";
      try {
        await ctx.runMutation(internal.assistant.releaseAiCreditReservation, {
          reservationLedgerId: args.creditReservationLedgerId,
          reason: "failed",
          timestamp: Date.now(),
        });
      } catch (releaseError) {
        logAssistantError("streamAssistantResponse", stage, releaseError, {
          threadId: args.threadId,
          clinicId: args.clinicId,
          userId: args.userId,
          promptMessageId: args.promptMessageId,
        });
      }

      stage = "saveFallbackMessage";
      try {
        await saveAssistantFallbackMessage(ctx, args, "error");
      } catch (fallbackError) {
        logAssistantError("streamAssistantResponse", stage, fallbackError, {
          threadId: args.threadId,
          clinicId: args.clinicId,
          userId: args.userId,
          promptMessageId: args.promptMessageId,
        });
        throw fallbackError;
      }

      return null;
    }
  },
});

export const recordAiCreditUsage = internalMutation({
  args: {
    reservationLedgerId: v.id("clinicAiUsageLedger"),
    usage: v.any(),
    providerMetadata: v.optional(v.any()),
    model: v.string(),
    provider: v.string(),
    timestamp: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await settleAiCredits(ctx, {
      reservationLedgerId: args.reservationLedgerId,
      usage: args.usage as LanguageModelUsage,
      providerMetadata: args.providerMetadata as ProviderMetadata | undefined,
      model: args.model,
      provider: args.provider,
      timestamp: args.timestamp,
    });

    return null;
  },
});

export const releaseAiCreditReservation = internalMutation({
  args: {
    reservationLedgerId: v.id("clinicAiUsageLedger"),
    reason: v.union(
      v.literal("completed"),
      v.literal("failed"),
      v.literal("reservation_failed"),
    ),
    timestamp: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await releaseAiCreditReservationInModel(ctx, args);

    return null;
  },
});
