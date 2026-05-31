import type { ModelMessage } from "ai";

export const DEFAULT_OPENROUTER_MODEL = "openai/gpt-oss-120b";

export const DEFAULT_OPENROUTER_PROVIDER_ROUTING = {
  only: ["cerebras"],
  quantizations: ["fp16"],
  allow_fallbacks: false,
};

export const DEFAULT_OPENROUTER_CHAT_SETTINGS = {
  provider: DEFAULT_OPENROUTER_PROVIDER_ROUTING,
  reasoning: {
    effort: "xhigh" as const,
    exclude: true,
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function stripOpenRouterReasoningFromProviderOptions(
  providerOptions: ModelMessage["providerOptions"],
): ModelMessage["providerOptions"] {
  if (!providerOptions || !isRecord(providerOptions.openrouter)) {
    return providerOptions;
  }

  const openrouterOptions = { ...providerOptions.openrouter };
  delete openrouterOptions.reasoning_details;

  const nextProviderOptions: Record<string, unknown> = {
    ...providerOptions,
  };

  if (Object.keys(openrouterOptions).length === 0) {
    delete nextProviderOptions.openrouter;
  } else {
    nextProviderOptions.openrouter = openrouterOptions;
  }

  return Object.keys(nextProviderOptions).length > 0
    ? (nextProviderOptions as ModelMessage["providerOptions"])
    : undefined;
}

export function stripReasoningFromAssistantContext(
  messages: ModelMessage[],
): ModelMessage[] {
  return messages.map((message) => {
    if (message.role !== "assistant") {
      return message;
    }

    if (typeof message.content === "string") {
      return {
        ...message,
        providerOptions: stripOpenRouterReasoningFromProviderOptions(
          message.providerOptions,
        ),
      };
    }

    const content = message.content.filter((part) => part.type !== "reasoning");

    return {
      ...message,
      content,
      providerOptions: stripOpenRouterReasoningFromProviderOptions(
        message.providerOptions,
      ),
    };
  });
}
