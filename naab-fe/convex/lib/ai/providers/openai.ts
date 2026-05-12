import { OpenAICompatibleProvider } from "./openaiCompatible";

export interface OpenAIProviderOptions {
  apiKey: string;
  baseUrl?: string;
  model?: string;
  defaultTimeoutMs?: number;
}

const DEFAULT_BASE_URL = "https://api.openai.com";
const DEFAULT_MODEL = "gpt-4o-mini";

export function createOpenAIProvider(opts: OpenAIProviderOptions) {
  return new OpenAICompatibleProvider({
    info: {
      id: "openai",
      label: "OpenAI",
      model: opts.model ?? DEFAULT_MODEL,
    },
    baseUrl: opts.baseUrl ?? DEFAULT_BASE_URL,
    apiKey: opts.apiKey,
    defaultModel: opts.model ?? DEFAULT_MODEL,
    defaultTimeoutMs: opts.defaultTimeoutMs ?? 60_000,
  });
}
