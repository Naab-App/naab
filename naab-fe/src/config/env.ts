import z from 'zod';

const trimmedRequiredString = z
  .string()
  .transform((value) => value.trim())
  .pipe(z.string().min(1));

const trimmedOptionalString = z
  .string()
  .optional()
  .transform((value) => (value ?? '').trim());

const optionalBooleanEnvFlag = z
  .string()
  .optional()
  .transform((value): boolean | null => {
    if (value === undefined) {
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
  });

const appEnvSchema = z
  .object({
    VITE_WHATSAPP_NUMBER: trimmedRequiredString,
    VITE_GOOGLE_OAUTH_CLIENT_ID: trimmedOptionalString,
    VITE_ENABLE_GOOGLE_OAUTH: optionalBooleanEnvFlag
  })
  .superRefine((env, ctx) => {
    const enableGoogleOAuth =
      env.VITE_ENABLE_GOOGLE_OAUTH ??
      env.VITE_GOOGLE_OAUTH_CLIENT_ID.length > 0;

    if (enableGoogleOAuth && env.VITE_GOOGLE_OAUTH_CLIENT_ID.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['VITE_GOOGLE_OAUTH_CLIENT_ID'],
        message:
          'VITE_GOOGLE_OAUTH_CLIENT_ID is required when Google OAuth is enabled'
      });
    }
  })
  .transform((env) => {
    const enableGoogleOAuth =
      env.VITE_ENABLE_GOOGLE_OAUTH ??
      env.VITE_GOOGLE_OAUTH_CLIENT_ID.length > 0;

    return {
      VITE_WHATSAPP_NUMBER: env.VITE_WHATSAPP_NUMBER,
      VITE_GOOGLE_OAUTH_CLIENT_ID: env.VITE_GOOGLE_OAUTH_CLIENT_ID,
      VITE_ENABLE_GOOGLE_OAUTH: enableGoogleOAuth
    };
  });

export type AppEnv = z.output<typeof appEnvSchema>;

function formatEnvError(error: z.ZodError): string {
  const fieldKeys = Object.keys(error.flatten().fieldErrors);

  if (fieldKeys.length > 0) {
    return `Invalid environment configuration: ${fieldKeys.join(', ')}`;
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
