import z from 'zod';

const trimmedRequiredString = z
  .string()
  .transform((value) => value.trim())
  .pipe(z.string().min(1));

function readOptionalBooleanEnv(value: unknown): boolean | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === '') return null;
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  console.warn(
    `[ENV] Expected VITE_ENABLE_GOOGLE_OAUTH to be "true" or "false", got "${value}". Falling back to automatic detection.`
  );

  return null;
}

const appEnvSchema = z
  .object({
    VITE_WHATSAPP_NUMBER: trimmedRequiredString,
    VITE_GOOGLE_OAUTH_CLIENT_ID: trimmedRequiredString,
    VITE_ENABLE_GOOGLE_OAUTH: z.unknown().optional()
  })
  .transform((env) => {
    const explicit = readOptionalBooleanEnv(env.VITE_ENABLE_GOOGLE_OAUTH);

    return {
      VITE_WHATSAPP_NUMBER: env.VITE_WHATSAPP_NUMBER,
      VITE_GOOGLE_OAUTH_CLIENT_ID: env.VITE_GOOGLE_OAUTH_CLIENT_ID,
      VITE_ENABLE_GOOGLE_OAUTH:
        explicit ?? env.VITE_GOOGLE_OAUTH_CLIENT_ID.length > 0
    };
  });

type AppEnv = z.output<typeof appEnvSchema>;

function formatEnvError(error: z.ZodError): string {
  const missingKeys = [
    ...new Set(
      error.issues
        .map((issue) => issue.path[0])
        .filter(
          (key): key is keyof z.input<typeof appEnvSchema> =>
            typeof key === 'string'
        )
    )
  ];

  if (missingKeys.length > 0) {
    return `Missing required environment variables: ${missingKeys.join(', ')}`;
  }

  return error.message;
}

function parseAppEnv(env: ImportMetaEnv): AppEnv {
  const result = appEnvSchema.safeParse(env);

  if (!result.success) {
    const message = formatEnvError(result.error);
    console.error(`[ENV] ${message}`);
    throw new Error(`[ENV] ${message}`);
  }

  return result.data;
}

export const appEnv = parseAppEnv(import.meta.env);
