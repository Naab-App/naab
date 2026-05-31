import {
  listUIMessages,
  syncStreams,
  vStreamArgs,
} from "@convex-dev/agent";
import { getAuthSessionId } from "@convex-dev/auth/server";
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalQuery } from "./_generated/server";
import {
  activeClinicMutation,
  activeClinicQuery,
  type ActiveClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { now } from "./model/clinical/common";
import { getAssistantAgent } from "./model/assistant";
import {
  ensureAssistantTextReply,
  saveAssistantFallbackMessage,
} from "./model/assistantReply";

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

export const sendMessage = activeClinicMutation({
  args: {
    threadId: v.string(),
    prompt: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    let stage = "requireThreadAccess";

    try {
      const thread = await requireAssistantThreadAccess(ctx, args.threadId);

      stage = "saveMessage";
      const { messageId } = await getAssistantAgent().saveMessage(ctx, {
        threadId: args.threadId,
        prompt: args.prompt,
        userId: ctx.userId,
        skipEmbeddings: true,
      });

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
        },
      );

      stage = "updateThread";
      await ctx.db.patch(thread._id, {
        updatedAt: now(),
      });

      return null;
    } catch (error) {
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
        { promptMessageId: args.promptMessageId },
        {
          saveStreamDeltas: { chunking: "word", throttleMs: 100 },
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

      return null;
    } catch (error) {
      logAssistantError("streamAssistantResponse", stage, error, {
        threadId: args.threadId,
        clinicId: args.clinicId,
        userId: args.userId,
        promptMessageId: args.promptMessageId,
      });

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
