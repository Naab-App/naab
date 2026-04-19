const REQUIRED_ENV_KEYS = [
  'VITE_API_BASE_URL',
  'VITE_WHATSAPP_NUMBER',
  'VITE_GOOGLE_OAUTH_CLIENT_ID'
] as const;

type RequiredEnvKey = (typeof REQUIRED_ENV_KEYS)[number];

type AppEnv = Record<RequiredEnvKey, string> & {
  VITE_ENABLE_GOOGLE_OAUTH: boolean;
};

function isMissingEnvValue(value: unknown): boolean {
  return typeof value !== 'string' || value.trim().length === 0;
}

function getMissingEnvKeys(env: ImportMetaEnv): RequiredEnvKey[] {
  return REQUIRED_ENV_KEYS.filter((key) => isMissingEnvValue(env[key]));
}

function createMissingEnvMessage(missingKeys: RequiredEnvKey[]): string {
  return `Missing required environment variables: ${missingKeys.join(', ')}`;
}

function readOptionalBooleanEnv(value: unknown): boolean | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === '') {
    return null;
  }

  if (normalized === 'true') {
    return true;
  }

  if (normalized === 'false') {
    return false;
  }

  console.warn(
    `[ENV] Expected VITE_ENABLE_GOOGLE_OAUTH to be "true" or "false", got "${value}". Falling back to automatic detection.`
  );

  return null;
}

function shouldEnableGoogleOAuth(env: ImportMetaEnv): boolean {
  const explicitValue = readOptionalBooleanEnv(env.VITE_ENABLE_GOOGLE_OAUTH);
  if (explicitValue !== null) {
    return explicitValue;
  }

  return !isMissingEnvValue(env.VITE_GOOGLE_OAUTH_CLIENT_ID);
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
    VITE_GOOGLE_OAUTH_CLIENT_ID: env.VITE_GOOGLE_OAUTH_CLIENT_ID.trim(),
    VITE_ENABLE_GOOGLE_OAUTH: shouldEnableGoogleOAuth(env)
  };
}

export const appEnv = validateEnvVariables(import.meta.env);
