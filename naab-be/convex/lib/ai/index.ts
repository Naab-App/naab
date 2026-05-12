import { AppError, ERROR_CODES } from "../errors";
import type { AIProvider } from "./provider";
import { createOllamaProvider } from "./providers/ollama";
import { createOpenAIProvider } from "./providers/openai";

/**
 * Estimated USD cost per million tokens. Used to record an indicative cost
 * alongside actual token usage. Local providers are recorded at $0.
 */
export const PROVIDER_COST_PER_MILLION_USD: Record<string, number> = {
  ollama: 0,
  openai: 0.5,
};

const DEFAULT_PROVIDER = "ollama";

export function getAIProvider(): AIProvider {
  const provider = (process.env.AI_PROVIDER ?? DEFAULT_PROVIDER).toLowerCase();
  const baseUrl = process.env.AI_BASE_URL;
  const model = process.env.AI_MODEL;
  const apiKey = process.env.AI_API_KEY;
  const timeoutMs = parsePositiveInt(process.env.AI_REQUEST_TIMEOUT_MS);

  if (provider === "ollama") {
    return createOllamaProvider({
      baseUrl,
      model,
      apiKey,
      defaultTimeoutMs: timeoutMs,
    });
  }

  if (provider === "openai") {
    if (!apiKey) {
      throw new AppError(ERROR_CODES.AI_PROVIDER_UNAVAILABLE);
    }
    return createOpenAIProvider({
      apiKey,
      baseUrl,
      model,
      defaultTimeoutMs: timeoutMs,
    });
  }

  // Treat anything else as a generic OpenAI-compatible endpoint (vLLM, etc.).
  if (provider === "vllm" || provider === "openai-compatible") {
    if (!baseUrl) {
      throw new AppError(ERROR_CODES.AI_PROVIDER_UNAVAILABLE);
    }
    return createOpenAIProvider({
      apiKey: apiKey ?? "no-key",
      baseUrl,
      model,
      defaultTimeoutMs: timeoutMs,
    });
  }

  throw new AppError(ERROR_CODES.AI_PROVIDER_UNAVAILABLE);
}

export function getActiveProviderId(): string {
  return (process.env.AI_PROVIDER ?? DEFAULT_PROVIDER).toLowerCase();
}

export function getActiveModelId(): string {
  return process.env.AI_MODEL ?? "qwen3:4b-instruct";
}

function parsePositiveInt(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return parsed;
}
