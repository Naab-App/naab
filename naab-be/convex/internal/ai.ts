import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { AppError, ERROR_CODES } from "../lib/errors";
import {
  AI_TOP_UP_PACKS,
  AI_TOP_UP_TOKENS,
  aiActionResultValidator,
  aiConversationModeValidator,
  aiMessageRoleValidator,
  aiToolCallStatusValidator,
  aiToolCallValidator,
  aiTopUpPackValidator,
  type AIToolCallShape,
} from "../lib/ai/schemaValidators";
import {
  assertHasTokens,
  getQuotaSnapshot,
  recordUsage,
} from "../lib/ai/quota";
import { AI_MESSAGE_RATE_LIMIT, consumeRateLimit } from "../lib/ai/rateLimit";
import { loadMemberContext } from "../model/authz/memberContext";

const PROMPT_TOKEN_ESTIMATE = 256;

export const loadMemberContextForAi = internalQuery({
  args: {
    userId: v.id("users"),
    clinicId: v.id("clinics"),
  },
  handler: async (ctx, args) => {
    const member = await loadMemberContext(ctx, args.userId, args.clinicId);
    if (!member) throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
    return {
      memberId: member.memberId,
      roleName: member.roleName,
      isOwner: member.isOwner,
      permissions: Array.from(member.permissions),
      dentistId: member.dentistId,
    };
  },
});

export const loadUserAndClinicForPrompt = internalQuery({
  args: {
    userId: v.id("users"),
    clinicId: v.id("clinics"),
  },
  handler: async (ctx, args) => {
    const [user, clinic] = await Promise.all([
      ctx.db.get(args.userId),
      ctx.db.get(args.clinicId),
    ]);
    if (!user) throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    if (!clinic) throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    return {
      userName:
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.name ||
        user.email ||
        "user",
      clinicName: clinic.name ?? "Clinic",
    };
  },
});

export const loadAiSettings = internalQuery({
  args: { clinicId: v.id("clinics") },
  handler: async (ctx, args) => {
    const settings = await ctx.db
      .query("aiSettings")
      .withIndex("by_clinic", (q) => q.eq("clinicId", args.clinicId))
      .unique();
    return (
      settings ?? {
        clinicId: args.clinicId,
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

export const reserveQuotaAndRateLimit = internalMutation({
  args: {
    userId: v.id("users"),
    clinicId: v.id("clinics"),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    await consumeRateLimit(ctx, args.userId, AI_MESSAGE_RATE_LIMIT, args.now);
    await assertHasTokens(ctx, args.clinicId, PROMPT_TOKEN_ESTIMATE, args.now);
  },
});

export const getQuotaSnapshotForClinic = internalQuery({
  args: {
    clinicId: v.id("clinics"),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    return await getQuotaSnapshot(ctx, args.clinicId, args.now);
  },
});

export const recordTokenUsage = internalMutation({
  args: {
    clinicId: v.id("clinics"),
    promptTokens: v.number(),
    completionTokens: v.number(),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    return await recordUsage(ctx, {
      clinicId: args.clinicId,
      promptTokens: args.promptTokens,
      completionTokens: args.completionTokens,
      now: args.now,
    });
  },
});

export const getOrCreateConversation = internalMutation({
  args: {
    clinicId: v.id("clinics"),
    userId: v.id("users"),
    conversationId: v.optional(v.id("aiConversations")),
    title: v.string(),
    mode: aiConversationModeValidator,
    model: v.optional(v.string()),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    if (args.conversationId) {
      const existing = await ctx.db.get(args.conversationId);
      if (!existing) throw new AppError(ERROR_CODES.AI_CONVERSATION_NOT_FOUND);
      if (
        existing.clinicId !== args.clinicId ||
        existing.userId !== args.userId
      ) {
        throw new AppError(ERROR_CODES.AI_CONVERSATION_NOT_FOUND);
      }
      return existing._id;
    }
    const insertedId = await ctx.db.insert("aiConversations", {
      clinicId: args.clinicId,
      userId: args.userId,
      title: args.title,
      mode: args.mode,
      model: args.model,
      createdAt: args.now,
      lastMessageAt: args.now,
      updatedAt: args.now,
    });
    return insertedId;
  },
});

export const appendMessage = internalMutation({
  args: {
    clinicId: v.id("clinics"),
    conversationId: v.id("aiConversations"),
    role: aiMessageRoleValidator,
    content: v.string(),
    toolCalls: v.optional(v.array(aiToolCallValidator)),
    toolName: v.optional(v.string()),
    toolCallId: v.optional(v.string()),
    promptTokens: v.optional(v.number()),
    completionTokens: v.optional(v.number()),
    totalTokens: v.optional(v.number()),
    model: v.optional(v.string()),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) {
      throw new AppError(ERROR_CODES.AI_CONVERSATION_NOT_FOUND);
    }
    const messageId = await ctx.db.insert("aiMessages", {
      clinicId: args.clinicId,
      conversationId: args.conversationId,
      role: args.role,
      content: args.content,
      toolCalls: args.toolCalls,
      toolName: args.toolName,
      toolCallId: args.toolCallId,
      promptTokens: args.promptTokens,
      completionTokens: args.completionTokens,
      totalTokens: args.totalTokens,
      model: args.model,
      createdAt: args.now,
    });
    await ctx.db.patch(args.conversationId, {
      lastMessageAt: args.now,
      updatedAt: args.now,
    });
    return messageId;
  },
});

export const updateAssistantMessageToolCallStatus = internalMutation({
  args: {
    messageId: v.id("aiMessages"),
    toolCallId: v.string(),
    status: aiToolCallStatusValidator,
    resultJson: v.optional(v.string()),
    errorCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (!message) return;
    const calls = (message.toolCalls ?? []) as AIToolCallShape[];
    const next = calls.map((call) =>
      call.id === args.toolCallId
        ? {
            ...call,
            status: args.status,
            resultJson: args.resultJson ?? call.resultJson,
            errorCode: args.errorCode ?? call.errorCode,
          }
        : call,
    );
    await ctx.db.patch(args.messageId, { toolCalls: next });
  },
});

export const findPendingToolCall = internalQuery({
  args: {
    clinicId: v.id("clinics"),
    conversationId: v.id("aiConversations"),
    toolCallId: v.string(),
  },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("aiMessages")
      .withIndex("by_conversation_and_createdAt", (q) =>
        q.eq("conversationId", args.conversationId),
      )
      .order("desc")
      .take(50);

    for (const message of messages) {
      if (message.clinicId !== args.clinicId) continue;
      const call = (message.toolCalls ?? []).find(
        (c) => c.id === args.toolCallId,
      );
      if (call) {
        return {
          messageId: message._id,
          toolName: call.name,
          argumentsJson: call.argumentsJson,
          status: call.status,
        };
      }
    }
    return null;
  },
});

export const logAction = internalMutation({
  args: {
    clinicId: v.id("clinics"),
    userId: v.id("users"),
    conversationId: v.optional(v.id("aiConversations")),
    messageId: v.optional(v.id("aiMessages")),
    toolName: v.string(),
    argumentsJson: v.string(),
    result: aiActionResultValidator,
    resultSummary: v.optional(v.string()),
    errorCode: v.optional(v.string()),
    entityType: v.optional(v.string()),
    entityId: v.optional(v.string()),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("aiActionLog", {
      clinicId: args.clinicId,
      userId: args.userId,
      conversationId: args.conversationId,
      messageId: args.messageId,
      toolName: args.toolName,
      argumentsJson: args.argumentsJson,
      result: args.result,
      resultSummary: args.resultSummary,
      errorCode: args.errorCode,
      entityType: args.entityType,
      entityId: args.entityId,
      createdAt: args.now,
    });
  },
});

export const loadConversationHistory = internalQuery({
  args: {
    clinicId: v.id("clinics"),
    conversationId: v.id("aiConversations"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("aiMessages")
      .withIndex("by_conversation_and_createdAt", (q) =>
        q.eq("conversationId", args.conversationId),
      )
      .order("asc")
      .take(args.limit ?? 200);
    return messages.filter((m) => m.clinicId === args.clinicId);
  },
});

export const createPendingTopUp = internalMutation({
  args: {
    clinicId: v.id("clinics"),
    userId: v.id("users"),
    pack: aiTopUpPackValidator,
    priceCents: v.number(),
    currency: v.string(),
    stripeCheckoutSessionId: v.string(),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    if (!AI_TOP_UP_PACKS.includes(args.pack)) {
      throw new AppError(ERROR_CODES.AI_TOP_UP_NOT_CONFIGURED);
    }
    const tokens = AI_TOP_UP_TOKENS[args.pack];
    const id = await ctx.db.insert("aiTokenTopUps", {
      clinicId: args.clinicId,
      purchasedByUserId: args.userId,
      pack: args.pack,
      tokens,
      tokensRemaining: tokens,
      priceCents: args.priceCents,
      currency: args.currency,
      status: "pending",
      stripeCheckoutSessionId: args.stripeCheckoutSessionId,
      createdAt: args.now,
      updatedAt: args.now,
    });
    return id;
  },
});

export const finalizeTopUpFromStripe = internalMutation({
  args: {
    stripeCheckoutSessionId: v.string(),
    stripePaymentIntentId: v.optional(v.string()),
    succeeded: v.boolean(),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("aiTokenTopUps")
      .withIndex("by_stripe_session", (q) =>
        q.eq("stripeCheckoutSessionId", args.stripeCheckoutSessionId),
      )
      .unique();
    if (!row) {
      throw new AppError(ERROR_CODES.AI_TOP_UP_NOT_FOUND);
    }
    if (row.status !== "pending") return row._id;
    await ctx.db.patch(row._id, {
      status: args.succeeded ? "succeeded" : "failed",
      stripePaymentIntentId: args.stripePaymentIntentId,
      completedAt: args.now,
      updatedAt: args.now,
    });
    return row._id;
  },
});

export type AiMemberContextResult = {
  memberId: Id<"clinicMembers">;
  roleName: string;
  isOwner: boolean;
  permissions: string[];
  dentistId: Id<"dentists"> | null;
};
export type AiConversationDoc = Doc<"aiConversations">;
