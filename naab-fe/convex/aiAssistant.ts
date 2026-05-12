import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { action, mutation, query } from "./_generated/server";
import {
  activeClinicMutation,
  activeClinicQuery,
  requireClinicPermission,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { PERMISSIONS } from "./lib/rbac/constants";
import {
  getActiveModelId,
  getAIProvider,
} from "./lib/ai";
import {
  AI_TOP_UP_PACKS,
  AI_TOP_UP_TOKENS,
  aiConversationModeValidator,
  aiTopUpPackValidator,
  type AIToolCallShape,
} from "./lib/ai/schemaValidators";
import { buildSystemPrompt, deriveConversationTitle } from "./lib/ai/systemPrompt";
import {
  ALL_TOOLS,
  getToolByName,
  getToolsForUser,
  runTool,
} from "./lib/ai/tools/registry";
import { toChatToolDefinition } from "./lib/ai/tools/types";
import type { ChatMessage } from "./lib/ai/provider";

const MAX_TOOL_LOOPS = 4;

/**
 * Lightweight timing collector for `sendMessage`. Phases are summed across
 * the tool-loop iterations, then emitted as a single structured log line at
 * the end of the request so we can see where time actually goes:
 *  - `setup`    : auth, RBAC, history load, prompt build
 *  - `model`    : total time inside provider.chat() across all loop iterations
 *  - `tools`    : total time inside runTool() across all loop iterations
 *  - `persist`  : total time spent in convex mutations (db round-trips)
 *  - `total`    : end-to-end wall-clock for the whole action
 *
 * Look for `[ai.sendMessage.timing]` lines in the convex dashboard logs.
 */
function makeTimer() {
  const startedAt = Date.now();
  const phases = { setup: 0, model: 0, tools: 0, persist: 0 };
  let modelCalls = 0;
  let toolCalls = 0;
  return {
    async time<P extends keyof typeof phases, T>(
      phase: P,
      fn: () => Promise<T>,
    ): Promise<T> {
      const t0 = Date.now();
      try {
        return await fn();
      } finally {
        phases[phase] += Date.now() - t0;
        if (phase === "model") modelCalls++;
        if (phase === "tools") toolCalls++;
      }
    },
    log(extra: Record<string, unknown>) {
      const total = Date.now() - startedAt;
      const overhead = Math.max(
        0,
        total - phases.setup - phases.model - phases.tools - phases.persist,
      );
      console.log(
        "[ai.sendMessage.timing]",
        JSON.stringify({
          ...extra,
          totalMs: total,
          setupMs: phases.setup,
          modelMs: phases.model,
          toolsMs: phases.tools,
          persistMs: phases.persist,
          otherMs: overhead,
          modelCalls,
          toolCalls,
        }),
      );
    },
  };
}

// ───── Queries ────────────────────────────────────────────────────────────────

export const listConversations = activeClinicQuery({
  args: {
    limit: v.optional(v.number()),
    includeArchived: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(Math.max(args.limit ?? 25, 1), 100);
    const conversations = await ctx.db
      .query("aiConversations")
      .withIndex("by_clinic_and_user_and_lastMessageAt", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("userId", ctx.userId),
      )
      .order("desc")
      .take(limit);
    const filtered = args.includeArchived
      ? conversations
      : conversations.filter((c) => c.archivedAt === undefined);
    return filtered.map(toConversationSummary);
  },
});

export const getConversation = activeClinicQuery({
  args: {
    conversationId: v.id("aiConversations"),
    messageLimit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (
      !conversation ||
      conversation.clinicId !== ctx.clinicId ||
      conversation.userId !== ctx.userId
    ) {
      throw new AppError(ERROR_CODES.AI_CONVERSATION_NOT_FOUND);
    }
    const limit = Math.min(Math.max(args.messageLimit ?? 200, 1), 500);
    const messages = await ctx.db
      .query("aiMessages")
      .withIndex("by_conversation_and_createdAt", (q) =>
        q.eq("conversationId", conversation._id),
      )
      .order("asc")
      .take(limit);

    return {
      conversation: toConversationSummary(conversation),
      messages: messages.map(toMessageDto),
    };
  },
});

export const getUsage = activeClinicQuery({
  args: {},
  handler: async (
    ctx,
  ): Promise<{
    planAllowance: number;
    topUpAvailable: number;
    used: number;
    remaining: number;
    periodStart: number;
    periodEnd: number;
  }> => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_READ);
    const now = Date.now();
    return await ctx.runQuery(internal.internal.ai.getQuotaSnapshotForClinic, {
      clinicId: ctx.clinicId,
      now,
    });
  },
});

export const listTopUpHistory = activeClinicQuery({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_READ);
    const limit = Math.min(Math.max(args.limit ?? 25, 1), 100);
    const rows = await ctx.db
      .query("aiTokenTopUps")
      .withIndex("by_clinic_and_createdAt", (q) =>
        q.eq("clinicId", ctx.clinicId),
      )
      .order("desc")
      .take(limit);
    return rows.map((row) => ({
      id: row._id,
      pack: row.pack,
      tokens: row.tokens,
      tokensRemaining: row.tokensRemaining,
      priceCents: row.priceCents,
      currency: row.currency,
      status: row.status,
      createdAt: row.createdAt,
      completedAt: row.completedAt,
    }));
  },
});

export const listAvailableTools = activeClinicQuery({
  args: {},
  handler: async (ctx) => {
    const tools = getToolsForUser(ctx.permissions);
    return tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      side: tool.side,
    }));
  },
});

export const getSettings = activeClinicQuery({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db
      .query("aiSettings")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .unique();
    return (
      settings ?? {
        clinicId: ctx.clinicId,
        autoExecuteSafeWrites: false,
        allowExternalProviders: false,
        saveVoiceTranscripts: false,
        redactPii: true,
        voiceLocale: undefined,
        updatedAt: 0,
      }
    );
  },
});

// ───── Mutations ──────────────────────────────────────────────────────────────

export const updateSettings = activeClinicMutation({
  args: {
    autoExecuteSafeWrites: v.optional(v.boolean()),
    allowExternalProviders: v.optional(v.boolean()),
    saveVoiceTranscripts: v.optional(v.boolean()),
    redactPii: v.optional(v.boolean()),
    voiceLocale: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.SUBSCRIPTION_MANAGE);
    const now = Date.now();
    const existing = await ctx.db
      .query("aiSettings")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        autoExecuteSafeWrites:
          args.autoExecuteSafeWrites ?? existing.autoExecuteSafeWrites,
        allowExternalProviders:
          args.allowExternalProviders ?? existing.allowExternalProviders,
        saveVoiceTranscripts:
          args.saveVoiceTranscripts ?? existing.saveVoiceTranscripts,
        redactPii: args.redactPii ?? existing.redactPii,
        voiceLocale: args.voiceLocale ?? existing.voiceLocale,
        updatedAt: now,
        updatedByUserId: ctx.userId,
      });
      return existing._id;
    }
    return await ctx.db.insert("aiSettings", {
      clinicId: ctx.clinicId,
      autoExecuteSafeWrites: args.autoExecuteSafeWrites ?? false,
      allowExternalProviders: args.allowExternalProviders ?? false,
      saveVoiceTranscripts: args.saveVoiceTranscripts ?? false,
      redactPii: args.redactPii ?? true,
      voiceLocale: args.voiceLocale,
      updatedAt: now,
      updatedByUserId: ctx.userId,
    });
  },
});

export const archiveConversation = activeClinicMutation({
  args: { conversationId: v.id("aiConversations") },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (
      !conversation ||
      conversation.clinicId !== ctx.clinicId ||
      conversation.userId !== ctx.userId
    ) {
      throw new AppError(ERROR_CODES.AI_CONVERSATION_NOT_FOUND);
    }
    await ctx.db.patch(conversation._id, {
      archivedAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

export const renameConversation = activeClinicMutation({
  args: {
    conversationId: v.id("aiConversations"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (
      !conversation ||
      conversation.clinicId !== ctx.clinicId ||
      conversation.userId !== ctx.userId
    ) {
      throw new AppError(ERROR_CODES.AI_CONVERSATION_NOT_FOUND);
    }
    const trimmed = args.title.trim();
    if (trimmed.length === 0 || trimmed.length > 200) {
      throw new AppError(ERROR_CODES.NAME_LENGTH_INVALID);
    }
    await ctx.db.patch(conversation._id, {
      title: trimmed,
      updatedAt: Date.now(),
    });
  },
});

// ───── Tool confirm / cancel mutations ───────────────────────────────────────
// These call internal mutations to keep the response surface minimal.

export const confirmToolCall = activeClinicMutation({
  args: {
    conversationId: v.id("aiConversations"),
    toolCallId: v.string(),
  },
  handler: async (ctx, args) => {
    // The actual execution happens inside a server-side action so it can
    // call other mutations. We just record an intent here and let the action
    // orchestrate. For simplicity, we mark the call as "executed" when the
    // action below finishes successfully.
    const conversation = await ctx.db.get(args.conversationId);
    if (
      !conversation ||
      conversation.clinicId !== ctx.clinicId ||
      conversation.userId !== ctx.userId
    ) {
      throw new AppError(ERROR_CODES.AI_CONVERSATION_NOT_FOUND);
    }
    return { conversationId: conversation._id, toolCallId: args.toolCallId };
  },
});

export const cancelToolCall = activeClinicMutation({
  args: {
    conversationId: v.id("aiConversations"),
    toolCallId: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (
      !conversation ||
      conversation.clinicId !== ctx.clinicId ||
      conversation.userId !== ctx.userId
    ) {
      throw new AppError(ERROR_CODES.AI_CONVERSATION_NOT_FOUND);
    }
    const pending = await ctx.runQuery(internal.internal.ai.findPendingToolCall, {
      clinicId: ctx.clinicId,
      conversationId: conversation._id,
      toolCallId: args.toolCallId,
    });
    if (!pending || pending.status !== "pending") {
      throw new AppError(ERROR_CODES.AI_TOOL_CALL_NOT_PENDING);
    }
    await ctx.runMutation(
      internal.internal.ai.updateAssistantMessageToolCallStatus,
      {
        messageId: pending.messageId,
        toolCallId: args.toolCallId,
        status: "cancelled",
      },
    );
    await ctx.runMutation(internal.internal.ai.logAction, {
      clinicId: ctx.clinicId,
      userId: ctx.userId,
      conversationId: conversation._id,
      messageId: pending.messageId,
      toolName: pending.toolName,
      argumentsJson: pending.argumentsJson,
      result: "rejected",
      now: Date.now(),
    });
  },
});

// ───── Actions ────────────────────────────────────────────────────────────────

export const sendMessage = action({
  args: {
    message: v.string(),
    conversationId: v.optional(v.id("aiConversations")),
    mode: v.optional(aiConversationModeValidator),
    locale: v.optional(v.union(v.literal("en"), v.literal("ar"))),
  },
  handler: async (ctx, args): Promise<{
    conversationId: Id<"aiConversations">;
    assistantText: string;
    pendingToolCalls: Array<{ id: string; name: string; argumentsJson: string }>;
  }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    const authSessionId = await getAuthSessionId(ctx);

    const now = Date.now();
    const timer = makeTimer();

    // Resolve clinic + permissions via shared internal helper (re-checks RBAC).
    const ctxResult = await timer.time("setup", () =>
      ctx.runQuery(
        internal.internal.actionContext.requireClinicPermissionForAction,
        {
          userId,
          authSessionId: authSessionId ?? null,
          clinicIdArg: undefined,
          permission: PERMISSIONS.DASHBOARD_READ,
        },
      ),
    );
    const clinicId = ctxResult.clinicId;

    const member = await timer.time("setup", () =>
      ctx.runQuery(internal.internal.ai.loadMemberContextForAi, {
        userId,
        clinicId,
      }),
    );
    const permissionSet = new Set<string>(member.permissions);
    if (member.isOwner) permissionSet.add("*");

    // Reserve quota + per-user rate limit (throws if either fails).
    await timer.time("setup", () =>
      ctx.runMutation(internal.internal.ai.reserveQuotaAndRateLimit, {
        userId,
        clinicId,
        now,
      }),
    );

    const aiSettings = await timer.time("setup", () =>
      ctx.runQuery(internal.internal.ai.loadAiSettings, { clinicId }),
    );
    const userClinic = await timer.time("setup", () =>
      ctx.runQuery(internal.internal.ai.loadUserAndClinicForPrompt, {
        userId,
        clinicId,
      }),
    );

    const locale = args.locale ?? "en";
    const model = getActiveModelId();

    const conversationId = await timer.time("persist", () =>
      ctx.runMutation(internal.internal.ai.getOrCreateConversation, {
        clinicId,
        userId,
        conversationId: args.conversationId,
        title: deriveConversationTitle(args.message),
        mode: args.mode ?? "chat",
        model,
        now,
      }),
    );

    // Append the user's new message.
    await timer.time("persist", () =>
      ctx.runMutation(internal.internal.ai.appendMessage, {
        clinicId,
        conversationId,
        role: "user",
        content: args.message,
        now,
      }),
    );

    // Build LLM context: system prompt + history.
    const history = await timer.time("setup", () =>
      ctx.runQuery(internal.internal.ai.loadConversationHistory, {
        clinicId,
        conversationId,
        limit: 60,
      }),
    );

    const systemPrompt = buildSystemPrompt({
      clinicName: userClinic.clinicName,
      userName: userClinic.userName,
      userRole: member.roleName,
      locale,
      permissions: permissionSet,
      autoExecuteSafeWrites: aiSettings.autoExecuteSafeWrites,
    });

    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...history.map(messageDocToChat),
    ];

    const provider = getAIProvider();
    const allowedTools = getToolsForUser(permissionSet);
    const toolDefs = allowedTools.map(toChatToolDefinition);

    const pendingToolCallsForUI: Array<{
      id: string;
      name: string;
      argumentsJson: string;
    }> = [];

    let lastAssistantText = "";

    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;

    for (let loop = 0; loop < MAX_TOOL_LOOPS; loop++) {
      const response = await timer.time("model", () =>
        provider.chat({
          model,
          messages,
          tools: toolDefs.length > 0 ? toolDefs : undefined,
          temperature: 0.2,
        }),
      );

      totalPromptTokens += response.usage.promptTokens;
      totalCompletionTokens += response.usage.completionTokens;

      await timer.time("persist", () =>
        ctx.runMutation(internal.internal.ai.recordTokenUsage, {
          clinicId,
          promptTokens: response.usage.promptTokens,
          completionTokens: response.usage.completionTokens,
          now: Date.now(),
        }),
      );

      const assistantMessage = response.message;
      lastAssistantText = assistantMessage.content ?? "";

      const toolCalls = assistantMessage.toolCalls ?? [];

      // Decide which tool calls auto-execute (read tools, or write tools when
      // auto-execute is enabled) vs which become pending UI confirmation.
      const autoExecuteThisRound: typeof toolCalls = [];
      const pendingThisRound: typeof toolCalls = [];
      for (const call of toolCalls) {
        const tool = getToolByName(call.name);
        if (!tool) {
          pendingThisRound.push(call);
          continue;
        }
        if (tool.side === "read") {
          autoExecuteThisRound.push(call);
        } else if (
          tool.side === "write" &&
          aiSettings.autoExecuteSafeWrites
        ) {
          autoExecuteThisRound.push(call);
        } else {
          pendingThisRound.push(call);
        }
      }

      // Persist the assistant turn (with all tool calls, statuses set
      // accordingly).
      const persistedToolCalls: AIToolCallShape[] = toolCalls.map((tc) => ({
        id: tc.id,
        name: tc.name,
        argumentsJson: tc.argumentsJson,
        status: pendingThisRound.includes(tc) ? "pending" : "executed",
      }));

      const assistantMessageId = await timer.time("persist", () =>
        ctx.runMutation(internal.internal.ai.appendMessage, {
          clinicId,
          conversationId,
          role: "assistant",
          content: assistantMessage.content ?? "",
          toolCalls:
            persistedToolCalls.length > 0 ? persistedToolCalls : undefined,
          promptTokens: response.usage.promptTokens,
          completionTokens: response.usage.completionTokens,
          totalTokens: response.usage.totalTokens,
          model: response.modelUsed ?? model,
          now: Date.now(),
        }),
      );

      // Append assistant turn to in-memory history for next loop iteration.
      messages.push({
        role: "assistant",
        content: assistantMessage.content ?? "",
        toolCalls,
      });

      // Auto-execute eligible tool calls and feed their outputs back to the LLM.
      for (const call of autoExecuteThisRound) {
        const outcome = await timer.time("tools", () =>
          runTool(call.name, call.argumentsJson, {
            ctx,
            userId,
            clinicId,
            permissions: permissionSet,
            locale,
          }),
        );
        const resultJson = JSON.stringify(
          outcome.ok
            ? outcome.result.data
            : {
                error: outcome.failure.errorCode,
                message: outcome.failure.message,
              },
        );
        await timer.time("persist", () =>
          ctx.runMutation(
            internal.internal.ai.updateAssistantMessageToolCallStatus,
            {
              messageId: assistantMessageId,
              toolCallId: call.id,
              status: outcome.ok ? "executed" : "failed",
              resultJson,
              errorCode: outcome.ok ? undefined : outcome.failure.errorCode,
            },
          ),
        );
        await timer.time("persist", () =>
          ctx.runMutation(internal.internal.ai.logAction, {
            clinicId,
            userId,
            conversationId,
            messageId: assistantMessageId,
            toolName: call.name,
            argumentsJson: call.argumentsJson,
            result: outcome.ok ? "executed" : "failed",
            resultSummary: outcome.ok
              ? outcome.result.summary
              : outcome.failure.message,
            errorCode: outcome.ok ? undefined : outcome.failure.errorCode,
            entityType: outcome.ok ? outcome.result.entityType : undefined,
            entityId: outcome.ok ? outcome.result.entityId : undefined,
            now: Date.now(),
          }),
        );

        // Append the tool result message both to the persisted history and the
        // in-flight chat history so the LLM can use it on the next loop.
        await timer.time("persist", () =>
          ctx.runMutation(internal.internal.ai.appendMessage, {
            clinicId,
            conversationId,
            role: "tool",
            content: resultJson,
            toolName: call.name,
            toolCallId: call.id,
            now: Date.now(),
          }),
        );
        messages.push({
          role: "tool",
          content: resultJson,
          toolCallId: call.id,
          name: call.name,
        });
      }

      pendingToolCallsForUI.push(
        ...pendingThisRound.map((tc) => ({
          id: tc.id,
          name: tc.name,
          argumentsJson: tc.argumentsJson,
        })),
      );

      // If we have nothing more to do, stop looping.
      if (autoExecuteThisRound.length === 0) {
        break;
      }
    }

    timer.log({
      conversationId,
      model,
      promptTokens: totalPromptTokens,
      completionTokens: totalCompletionTokens,
      pendingToolCallCount: pendingToolCallsForUI.length,
    });

    return {
      conversationId,
      assistantText: lastAssistantText,
      pendingToolCalls: pendingToolCallsForUI,
    };
  },
});

export const executePendingToolCall = action({
  args: {
    conversationId: v.id("aiConversations"),
    toolCallId: v.string(),
    confirmationPhrase: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ executed: boolean; resultJson?: string }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    const authSessionId = await getAuthSessionId(ctx);
    const ctxResult = await ctx.runQuery(
      internal.internal.actionContext.requireClinicPermissionForAction,
      {
        userId,
        authSessionId: authSessionId ?? null,
        clinicIdArg: undefined,
        permission: PERMISSIONS.DASHBOARD_READ,
      },
    );
    const clinicId = ctxResult.clinicId;

    const member = await ctx.runQuery(
      internal.internal.ai.loadMemberContextForAi,
      { userId, clinicId },
    );
    const permissionSet = new Set<string>(member.permissions);
    if (member.isOwner) permissionSet.add("*");

    const pending = await ctx.runQuery(internal.internal.ai.findPendingToolCall, {
      clinicId,
      conversationId: args.conversationId,
      toolCallId: args.toolCallId,
    });
    if (!pending) throw new AppError(ERROR_CODES.AI_TOOL_CALL_NOT_FOUND);
    if (pending.status !== "pending")
      throw new AppError(ERROR_CODES.AI_TOOL_CALL_NOT_PENDING);

    const tool = getToolByName(pending.toolName);
    if (!tool) throw new AppError(ERROR_CODES.AI_TOOL_NOT_FOUND);

    if (tool.side === "destructive") {
      // Soft check; UI is the source of truth for the phrase, but we require
      // a non-empty confirmation to be passed.
      if (!args.confirmationPhrase || args.confirmationPhrase.trim().length === 0) {
        throw new AppError(ERROR_CODES.AI_TOOL_NOT_PERMITTED);
      }
    }

    const outcome = await runTool(pending.toolName, pending.argumentsJson, {
      ctx,
      userId,
      clinicId,
      permissions: permissionSet,
      locale: "en",
    });
    const resultJson = JSON.stringify(
      outcome.ok ? outcome.result.data : { error: outcome.failure.errorCode, message: outcome.failure.message },
    );

    await ctx.runMutation(
      internal.internal.ai.updateAssistantMessageToolCallStatus,
      {
        messageId: pending.messageId,
        toolCallId: args.toolCallId,
        status: outcome.ok ? "executed" : "failed",
        resultJson,
        errorCode: outcome.ok ? undefined : outcome.failure.errorCode,
      },
    );

    await ctx.runMutation(internal.internal.ai.logAction, {
      clinicId,
      userId,
      conversationId: args.conversationId,
      messageId: pending.messageId,
      toolName: pending.toolName,
      argumentsJson: pending.argumentsJson,
      result: outcome.ok ? "executed" : "failed",
      resultSummary: outcome.ok ? outcome.result.summary : outcome.failure.message,
      errorCode: outcome.ok ? undefined : outcome.failure.errorCode,
      entityType: outcome.ok ? outcome.result.entityType : undefined,
      entityId: outcome.ok ? outcome.result.entityId : undefined,
      now: Date.now(),
    });

    // Persist the tool result so the next assistant turn (if any) can see it.
    await ctx.runMutation(internal.internal.ai.appendMessage, {
      clinicId,
      conversationId: args.conversationId,
      role: "tool",
      content: resultJson,
      toolName: pending.toolName,
      toolCallId: args.toolCallId,
      now: Date.now(),
    });

    return { executed: outcome.ok, resultJson };
  },
});

export const purchaseTopUp = action({
  args: {
    pack: aiTopUpPackValidator,
    successUrl: v.string(),
    cancelUrl: v.string(),
  },
  handler: async (ctx, args): Promise<{ checkoutUrl: string; topUpId: Id<"aiTokenTopUps"> }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    const authSessionId = await getAuthSessionId(ctx);

    const ctxResult = await ctx.runQuery(
      internal.internal.actionContext.requireClinicPermissionForAction,
      {
        userId,
        authSessionId: authSessionId ?? null,
        clinicIdArg: undefined,
        permission: PERMISSIONS.SUBSCRIPTION_MANAGE,
      },
    );
    const clinicId = ctxResult.clinicId;

    const stripeSecret = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecret) {
      throw new AppError(ERROR_CODES.AI_TOP_UP_NOT_CONFIGURED);
    }
    const priceIdMap: Record<string, string | undefined> = {
      ai_tokens_100k: process.env.STRIPE_PRICE_AI_TOKENS_100K,
      ai_tokens_1m: process.env.STRIPE_PRICE_AI_TOKENS_1M,
      ai_tokens_10m: process.env.STRIPE_PRICE_AI_TOKENS_10M,
    };
    const priceId = priceIdMap[args.pack];
    if (!priceId) throw new AppError(ERROR_CODES.AI_TOP_UP_NOT_CONFIGURED);
    if (!AI_TOP_UP_PACKS.includes(args.pack)) {
      throw new AppError(ERROR_CODES.AI_TOP_UP_NOT_CONFIGURED);
    }

    const tokens = AI_TOP_UP_TOKENS[args.pack];

    // Create a Stripe Checkout Session via REST so we don't pull in the SDK.
    const params = new URLSearchParams();
    params.append("mode", "payment");
    params.append("line_items[0][price]", priceId);
    params.append("line_items[0][quantity]", "1");
    params.append("success_url", args.successUrl);
    params.append("cancel_url", args.cancelUrl);
    params.append("metadata[clinicId]", clinicId);
    params.append("metadata[userId]", userId);
    params.append("metadata[pack]", args.pack);
    params.append("metadata[tokens]", String(tokens));

    const resp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    if (!resp.ok) {
      throw new AppError(ERROR_CODES.AI_PROVIDER_ERROR);
    }
    const session = (await resp.json()) as {
      id: string;
      url: string;
      amount_total?: number;
      currency?: string;
    };

    const topUpId = await ctx.runMutation(
      internal.internal.ai.createPendingTopUp,
      {
        clinicId,
        userId,
        pack: args.pack,
        priceCents: session.amount_total ?? 0,
        currency: session.currency ?? "usd",
        stripeCheckoutSessionId: session.id,
        now: Date.now(),
      },
    );

    return { checkoutUrl: session.url, topUpId };
  },
});

// ───── Helpers ────────────────────────────────────────────────────────────────

function toConversationSummary(c: Doc<"aiConversations">) {
  return {
    id: c._id,
    title: c.title,
    mode: c.mode,
    model: c.model,
    archivedAt: c.archivedAt,
    createdAt: c.createdAt,
    lastMessageAt: c.lastMessageAt,
  };
}

function toMessageDto(m: Doc<"aiMessages">) {
  return {
    id: m._id,
    role: m.role,
    content: m.content,
    toolCalls: m.toolCalls,
    toolName: m.toolName,
    toolCallId: m.toolCallId,
    promptTokens: m.promptTokens,
    completionTokens: m.completionTokens,
    totalTokens: m.totalTokens,
    model: m.model,
    createdAt: m.createdAt,
  };
}

function messageDocToChat(m: Doc<"aiMessages">): ChatMessage {
  const toolCalls = m.toolCalls
    ? m.toolCalls.map((tc) => ({
        id: tc.id,
        name: tc.name,
        argumentsJson: tc.argumentsJson,
      }))
    : undefined;
  return {
    role: m.role,
    content: m.content,
    toolCalls,
    toolCallId: m.toolCallId,
    name: m.toolName,
  };
}
