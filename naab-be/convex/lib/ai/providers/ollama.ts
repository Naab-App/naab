import { OpenAICompatibleProvider } from "./openaiCompatible";

export interface OllamaProviderOptions {
  baseUrl?: string;
  model?: string;
  apiKey?: string;
  defaultTimeoutMs?: number;
}

const DEFAULT_BASE_URL = "http://host.docker.internal:11434";
const DEFAULT_MODEL = "qwen3:4b-instruct";

export function createOllamaProvider(opts: OllamaProviderOptions = {}) {
  return new OpenAICompatibleProvider({
    info: {
      id: "ollama",
      label: "Ollama (local)",
      model: opts.model ?? DEFAULT_MODEL,
    },
    baseUrl: opts.baseUrl ?? DEFAULT_BASE_URL,
    apiKey: opts.apiKey ?? "ollama",
    defaultModel: opts.model ?? DEFAULT_MODEL,
    defaultTimeoutMs: opts.defaultTimeoutMs ?? 120_000,
  });
}
