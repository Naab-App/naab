import {
  AIProviderError,
  type AIProvider,
  type AIProviderInfo,
  type ChatCompletionRequest,
  type ChatCompletionResponse,
  type ChatMessage,
  type ChatRole,
  type ChatToolCall,
  type ChatToolDefinition,
  type ChatUsage,
} from "../provider";

interface OpenAIWireToolCall {
  id: string;
  type?: string;
  function: { name: string; arguments: string };
}

interface OpenAIWireMessage {
  role: ChatRole;
  content: string | null;
  tool_calls?: OpenAIWireToolCall[];
  tool_call_id?: string;
  name?: string;
}

interface OpenAIWireResponse {
  id?: string;
  model?: string;
  choices?: Array<{
    index?: number;
    message: OpenAIWireMessage;
    finish_reason?: string;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export interface OpenAICompatibleProviderOptions {
  info: AIProviderInfo;
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
  defaultTimeoutMs?: number;
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly info: AIProviderInfo;
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly defaultModel: string;
  private readonly defaultTimeoutMs: number;

  constructor(opts: OpenAICompatibleProviderOptions) {
    this.info = opts.info;
    this.baseUrl = stripTrailingSlash(opts.baseUrl);
    this.apiKey = opts.apiKey;
    this.defaultModel = opts.defaultModel;
    this.defaultTimeoutMs = opts.defaultTimeoutMs ?? 60_000;
  }

  async chat(req: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const url = `${this.baseUrl}/v1/chat/completions`;
    const body = this.buildBody(req);
    const controller = new AbortController();
    const timeout = req.timeoutMs ?? this.defaultTimeoutMs;
    const timer = setTimeout(() => controller.abort(), timeout);

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: this.buildHeaders(),
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      throw new AIProviderError(
        `Failed to reach AI provider at ${url}: ${describeError(err)}`,
        { cause: err },
      );
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const text = await safeReadText(response);
      throw new AIProviderError(
        `AI provider returned ${response.status}: ${text || response.statusText}`,
        { status: response.status },
      );
    }

    const json = (await response.json()) as OpenAIWireResponse;
    const choice = json.choices?.[0];
    if (!choice) {
      throw new AIProviderError("AI provider returned no choices");
    }

    const usage: ChatUsage = {
      promptTokens: json.usage?.prompt_tokens ?? 0,
      completionTokens: json.usage?.completion_tokens ?? 0,
      totalTokens:
        json.usage?.total_tokens ??
        (json.usage?.prompt_tokens ?? 0) +
          (json.usage?.completion_tokens ?? 0),
    };

    return {
      message: fromWireMessage(choice.message),
      usage,
      finishReason: choice.finish_reason,
      modelUsed: json.model,
    };
  }

  private buildBody(req: ChatCompletionRequest) {
    const body: Record<string, unknown> = {
      model: req.model || this.defaultModel,
      messages: toWireMessages(req.messages),
    };

    if (req.temperature !== undefined) body.temperature = req.temperature;
    if (req.maxOutputTokens !== undefined)
      body.max_tokens = req.maxOutputTokens;

    if (req.tools && req.tools.length > 0) {
      body.tools = req.tools.map(toWireTool);
      body.tool_choice = "auto";
    }

    return body;
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
    return headers;
  }
}

function toWireTool(tool: ChatToolDefinition) {
  return {
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  };
}

function toWireMessages(messages: ChatMessage[]): OpenAIWireMessage[] {
  return messages.map<OpenAIWireMessage>((m) => {
    const wire: OpenAIWireMessage = {
      role: m.role,
      content: m.content,
    };
    if (m.name) wire.name = m.name;
    if (m.toolCallId) wire.tool_call_id = m.toolCallId;
    if (m.toolCalls && m.toolCalls.length > 0) {
      wire.tool_calls = m.toolCalls.map<OpenAIWireToolCall>((tc) => ({
        id: tc.id,
        type: "function",
        function: { name: tc.name, arguments: tc.argumentsJson },
      }));
    }
    return wire;
  });
}

function fromWireMessage(wire: OpenAIWireMessage): ChatMessage {
  const message: ChatMessage = {
    role: wire.role,
    content: wire.content ?? "",
  };
  if (wire.name) message.name = wire.name;
  if (wire.tool_call_id) message.toolCallId = wire.tool_call_id;
  if (wire.tool_calls && wire.tool_calls.length > 0) {
    message.toolCalls = wire.tool_calls.map<ChatToolCall>((tc) => ({
      id: tc.id,
      name: tc.function.name,
      argumentsJson: tc.function.arguments ?? "{}",
    }));
  }
  return message;
}

function stripTrailingSlash(url: string): string {
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

async function safeReadText(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return "";
  }
}

function describeError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
