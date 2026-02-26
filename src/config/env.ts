const REQUIRED_ENV_KEYS = [
  'VITE_API_BASE_URL',
  'VITE_WHATSAPP_NUMBER',
  'VITE_GOOGLE_OAUTH_CLIENT_ID'
] as const;

type RequiredEnvKey = (typeof REQUIRED_ENV_KEYS)[number];

type AppEnv = Record<RequiredEnvKey, string>;

function isMissingEnvValue(value: unknown): boolean {
  return typeof value !== 'string' || value.trim().length === 0;
}

function getMissingEnvKeys(env: ImportMetaEnv): RequiredEnvKey[] {
  return REQUIRED_ENV_KEYS.filter((key) => isMissingEnvValue(env[key]));
}

function createMissingEnvMessage(missingKeys: RequiredEnvKey[]): string {
  return `Missing required environment variables: ${missingKeys.join(', ')}`;
}

export function validateEnvVariables(env: ImportMetaEnv): AppEnv {
  const missingKeys = getMissingEnvKeys(env);

  if (missingKeys.length > 0) {
    const message = createMissingEnvMessage(missingKeys);
    console.error(`[ENV] ${message}`);
    throw new Error(`[ENV] ${message}`);
  }

  return {
    VITE_API_BASE_URL: env.VITE_API_BASE_URL.trim(),
    VITE_WHATSAPP_NUMBER: env.VITE_WHATSAPP_NUMBER.trim(),
    VITE_GOOGLE_OAUTH_CLIENT_ID: env.VITE_GOOGLE_OAUTH_CLIENT_ID.trim()
  };
}

export const appEnv = validateEnvVariables(import.meta.env);
