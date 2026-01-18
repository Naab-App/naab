import { i18n } from '@/integrations/i18n';
import { ApiError, getErrorTranslation } from '@/lib/errors';
import { toast } from 'sonner';

const OAUTH_ERROR_CODE_TO_TRANSLATION_KEY: Record<string, string> = {
  access_denied: 'errors.oauth.access_denied',
  invalid_request: 'errors.oauth.invalid_request',
  server_error: 'errors.oauth.server_error',
  temporarily_unavailable: 'errors.oauth.temporarily_unavailable'
};

export function getOAuthErrorMessage(
  error: string,
  description?: string | null
): string {
  const translationKey = OAUTH_ERROR_CODE_TO_TRANSLATION_KEY[error];
  if (translationKey) {
    return i18n.t(translationKey);
  }
  return description || i18n.t('errors.oauth.default');
}

export interface HandleApiErrorOptions {
  endpoint?: string;
  fallbackMessage?: string;
  silent?: boolean;
}

function getTranslatedMessage(
  apiError: ApiError,
  options?: HandleApiErrorOptions
): string {
  const endpoint = options?.endpoint ?? apiError.getEndpoint();
  const code = apiError.getCode();
  const status = apiError.getStatus();
  const translated = getErrorTranslation(
    i18n.t.bind(i18n),
    code,
    status,
    endpoint
  );
  if (translated && translated !== 'errors.default') {
    return translated;
  }
  if (apiError.message && apiError.message !== 'An error occurred') {
    return apiError.message;
  }
  return options?.fallbackMessage ?? i18n.t('errors.default');
}

export function handleApiError(
  error: unknown,
  optionsOrFallback?: HandleApiErrorOptions | string
): void {
  const options: HandleApiErrorOptions | undefined =
    typeof optionsOrFallback === 'string'
      ? { fallbackMessage: optionsOrFallback }
      : optionsOrFallback;
  const apiError = ApiError.from(error);
  const translatedMessage = getTranslatedMessage(apiError, options);
  if (!options?.silent) {
    toast.error(translatedMessage);
  }
}

export function getApiErrorMessage(
  error: unknown,
  options?: HandleApiErrorOptions
): string {
  const apiError = ApiError.from(error);
  return getTranslatedMessage(apiError, options);
}
