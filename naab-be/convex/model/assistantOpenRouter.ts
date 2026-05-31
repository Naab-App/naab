import type { AssistantModelMessage, ModelMessage, ProviderMetadata } from "ai";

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
    exclude: false,
  },
  usage: {
    include: true,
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
  delete openrouterOptions.reasoning;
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

type AssistantMessageWithReasoningFields = ModelMessage & {
  reasoning?: unknown;
  reasoning_details?: unknown;
  providerMetadata?: ProviderMetadata;
};

function stripOpenRouterReasoningFromProviderMetadata(
  providerMetadata: ProviderMetadata | undefined,
): ProviderMetadata | undefined {
  if (!providerMetadata || !isRecord(providerMetadata.openrouter)) {
    return providerMetadata;
  }

  const openrouterMetadata = { ...providerMetadata.openrouter };
  delete openrouterMetadata.reasoning;
  delete openrouterMetadata.reasoning_details;

  const nextProviderMetadata: Record<string, unknown> = {
    ...providerMetadata,
  };

  if (Object.keys(openrouterMetadata).length === 0) {
    delete nextProviderMetadata.openrouter;
  } else {
    nextProviderMetadata.openrouter = openrouterMetadata;
  }

  return Object.keys(nextProviderMetadata).length > 0
    ? (nextProviderMetadata as ProviderMetadata)
    : undefined;
}

function stripTopLevelReasoningFields(
  message: AssistantMessageWithReasoningFields,
): ModelMessage {
  const { reasoning: _reasoning, reasoning_details: _reasoningDetails, ...rest } =
    message;

  return rest;
}

type AssistantContentPart = Exclude<
  AssistantModelMessage["content"],
  string
>[number];

function stripProviderFieldsFromContentPart(
  part: AssistantContentPart,
): AssistantContentPart {
  const providerOptions =
    "providerOptions" in part
      ? stripOpenRouterReasoningFromProviderOptions(part.providerOptions)
      : undefined;
  const providerMetadata =
    "providerMetadata" in part
      ? stripOpenRouterReasoningFromProviderMetadata(
          part.providerMetadata as ProviderMetadata | undefined,
        )
      : undefined;
  const { providerOptions: _options, providerMetadata: _metadata, ...rest } =
    part as AssistantContentPart & {
      providerOptions?: ModelMessage["providerOptions"];
      providerMetadata?: ProviderMetadata;
    };

  return {
    ...rest,
    ...(providerOptions ? { providerOptions } : {}),
    ...(providerMetadata ? { providerMetadata } : {}),
  } as AssistantContentPart;
}

function stripReasoningFromAssistantContent(
  content: AssistantModelMessage["content"],
): AssistantModelMessage["content"] {
  if (typeof content === "string") {
    return content;
  }

  return content
    .filter((part) => part.type !== "reasoning")
    .map((part) => stripProviderFieldsFromContentPart(part));
}

export function prepareAssistantContextStep({
  messages,
}: {
  messages: ModelMessage[];
}) {
  return {
    messages: stripReasoningFromAssistantContext(messages),
  };
}

export function stripReasoningFromAssistantContext(
  messages: ModelMessage[],
): ModelMessage[] {
  return messages.map((message): ModelMessage => {
    if (message.role !== "assistant") {
      return message;
    }

    const withoutTopLevelReasoning = stripTopLevelReasoningFields(
      message as AssistantMessageWithReasoningFields,
    );
    const {
      providerMetadata: originalProviderMetadata,
      ...assistantMessage
    } = withoutTopLevelReasoning as AssistantMessageWithReasoningFields;
    const providerOptions = stripOpenRouterReasoningFromProviderOptions(
      assistantMessage.providerOptions,
    );
    const providerMetadata = stripOpenRouterReasoningFromProviderMetadata(
      originalProviderMetadata,
    );

    const content = stripReasoningFromAssistantContent(
      assistantMessage.content as AssistantModelMessage["content"],
    );

    return {
      ...assistantMessage,
      content,
      providerOptions,
      ...(providerMetadata ? { providerMetadata } : {}),
    } as ModelMessage;
  });
}
