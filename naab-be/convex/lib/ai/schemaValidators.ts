import { v } from "convex/values";
import { literalUnion } from "../validators";

export const AI_CONVERSATION_MODES = ["chat", "voice"] as const;
export type AIConversationMode = (typeof AI_CONVERSATION_MODES)[number];

export const AI_MESSAGE_ROLES = [
  "system",
  "user",
  "assistant",
  "tool",
] as const;
export type AIMessageRole = (typeof AI_MESSAGE_ROLES)[number];

export const AI_TOOL_CALL_STATUSES = [
  "pending",
  "executed",
  "rejected",
  "failed",
  "cancelled",
] as const;
export type AIToolCallStatus = (typeof AI_TOOL_CALL_STATUSES)[number];

export const AI_ACTION_RESULTS = ["executed", "rejected", "failed"] as const;
export type AIActionResult = (typeof AI_ACTION_RESULTS)[number];

export const AI_TOP_UP_STATUSES = [
  "pending",
  "succeeded",
  "failed",
  "refunded",
] as const;
export type AITopUpStatus = (typeof AI_TOP_UP_STATUSES)[number];

export const AI_TOP_UP_PACKS = [
  "ai_tokens_100k",
  "ai_tokens_1m",
  "ai_tokens_10m",
] as const;
export type AITopUpPack = (typeof AI_TOP_UP_PACKS)[number];

export const AI_TOP_UP_TOKENS: Record<AITopUpPack, number> = {
  ai_tokens_100k: 100_000,
  ai_tokens_1m: 1_000_000,
  ai_tokens_10m: 10_000_000,
};

export const aiConversationModeValidator = literalUnion(AI_CONVERSATION_MODES);
export const aiMessageRoleValidator = literalUnion(AI_MESSAGE_ROLES);
export const aiToolCallStatusValidator = literalUnion(AI_TOOL_CALL_STATUSES);
export const aiActionResultValidator = literalUnion(AI_ACTION_RESULTS);
export const aiTopUpStatusValidator = literalUnion(AI_TOP_UP_STATUSES);
export const aiTopUpPackValidator = literalUnion(AI_TOP_UP_PACKS);

export const aiToolCallValidator = v.object({
  id: v.string(),
  name: v.string(),
  argumentsJson: v.string(),
  status: aiToolCallStatusValidator,
  resultJson: v.optional(v.string()),
  errorCode: v.optional(v.string()),
});

export type AIToolCallShape = {
  id: string;
  name: string;
  argumentsJson: string;
  status: AIToolCallStatus;
  resultJson?: string;
  errorCode?: string;
};
