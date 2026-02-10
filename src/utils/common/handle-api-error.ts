import { toast } from 'sonner';

import { i18n } from '@/integrations/i18n';
import {
  ApiError,
  getErrorTranslation,
  sanitizeErrorMessage
} from '@/lib/errors';
import { ERROR_CODE_TO_DEFAULT_FIELD } from '@/lib/errors/constants';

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

function getTranslatedMessage(apiError: ApiError): string {
  const translated = getErrorTranslation(i18n.t.bind(i18n), apiError.getCode());
  if (translated && translated !== 'errors.default') {
    return translated;
  }

  if (apiError.message && apiError.message !== 'An error occurred') {
    const sanitized = sanitizeErrorMessage(apiError.message);
    if (sanitized) {
      return sanitized;
    }
  }

  return i18n.t('errors.default');
}

function getFieldForErrorCode(code: string): string | undefined {
  return ERROR_CODE_TO_DEFAULT_FIELD[code];
}

export function handleApiError(error: unknown): void {
  const apiError = ApiError.from(error);
  const translatedMessage = getTranslatedMessage(apiError);
  toast.error(translatedMessage);
}

export function handleFormApiError(
  error: unknown,
  fieldMap?: Record<string, string>
): { fields: Record<string, string> } | undefined {
  const apiError = ApiError.from(error);
  let errorField = apiError.getField();
  if (!errorField) {
    errorField = getFieldForErrorCode(apiError.getCode());
  }
  if (errorField) {
    const mappedField = fieldMap?.[errorField] ?? errorField;
    const translatedMessage = getTranslatedMessage(apiError);
    return { fields: { [mappedField]: translatedMessage } };
  }
  handleApiError(error);
  return undefined;
}

export function getApiErrorMessage(error: unknown): string {
  const apiError = ApiError.from(error);
  return getTranslatedMessage(apiError);
}

export function getApiError(error: unknown): ApiError {
  return ApiError.from(error);
}
