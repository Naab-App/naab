/**
 * Provider-agnostic chat completion API used by the assistant.
 *
 * Mirrors the shape of OpenAI Chat Completions so that Ollama (running locally
 * via Docker) and hosted OpenAI / vLLM clusters can be swapped behind a single
 * interface. We intentionally only surface the small subset of fields the
 * assistant actually uses today; the underlying provider may return more.
 */

export type ChatRole = "system" | "user" | "assistant" | "tool";

export interface ChatToolCall {
  id: string;
  name: string;
  argumentsJson: string;
}

export interface ChatMessage {
  role: ChatRole;
  content: string;
  name?: string;
  toolCalls?: ChatToolCall[];
  toolCallId?: string;
}

export interface ChatToolDefinition {
  name: string;
  description: string;
  /** JSON Schema describing the tool's argument object. */
  parameters: Record<string, unknown>;
}

export interface ChatCompletionRequest {
  model: string;
  messages: ChatMessage[];
  tools?: ChatToolDefinition[];
  temperature?: number;
  maxOutputTokens?: number;
  /** Hard wall-clock cap for a single round-trip. */
  timeoutMs?: number;
}

export interface ChatUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface ChatCompletionResponse {
  message: ChatMessage;
  usage: ChatUsage;
  finishReason?: string;
  /** Raw model id reported by the provider (may differ from request). */
  modelUsed?: string;
}

export interface AIProviderInfo {
  /** Provider key (`ollama`, `openai`, `vllm`, ...). */
  id: string;
  /** Default model id for this provider/instance. */
  model: string;
  /** Human-readable label for diagnostics + UI. */
  label: string;
}

export interface AIProvider {
  info: AIProviderInfo;
  chat(req: ChatCompletionRequest): Promise<ChatCompletionResponse>;
}

export class AIProviderError extends Error {
  readonly status?: number;
  readonly providerCode?: string;

  constructor(
    message: string,
    options?: { status?: number; providerCode?: string; cause?: unknown },
  ) {
    super(message);
    this.name = "AIProviderError";
    this.status = options?.status;
    this.providerCode = options?.providerCode;
    if (options?.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}
