import { i18n } from '@/integrations/i18n';
import {
  ApiError,
  getErrorTranslation,
  sanitizeErrorMessage
} from '@/lib/errors';
import { ERROR_CODE_TO_DEFAULT_FIELD } from '@/lib/errors/constants';
import type { ErrorDisplayMode, HandleErrorOptions } from '@/lib/errors/types';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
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

function getTranslatedMessage(apiError: ApiError): string {
  // First, try to get a translation based on the error code
  const translated = getErrorTranslation(i18n.t.bind(i18n), apiError.getCode());
  if (translated && translated !== 'errors.default') {
    return translated;
  }

  // If no translation found, try to use the original message
  // but only if it's readable and user-friendly
  if (apiError.message && apiError.message !== 'An error occurred') {
    const sanitized = sanitizeErrorMessage(apiError.message);
    if (sanitized) {
      return sanitized;
    }
  }

  // Fall back to a generic error message
  return i18n.t('errors.default');
}

function getFieldForErrorCode(code: string): string | undefined {
  return ERROR_CODE_TO_DEFAULT_FIELD[code];
}

function setFormFieldError<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  field: Path<TFieldValues>,
  message: string
): void {
  form.setError(field, { type: 'server', message });
}

function handleFormError<TFieldValues extends FieldValues>(
  apiError: ApiError,
  options: HandleErrorOptions<TFieldValues>
): boolean {
  if (!options.form) return false;
  const form = options.form;
  const fieldMap = options.fieldMap;
  let errorField = apiError.getField();
  if (!errorField) {
    errorField = getFieldForErrorCode(apiError.getCode());
  }
  if (!errorField) return false;
  const mappedField =
    fieldMap?.[errorField] ?? (errorField as Path<TFieldValues>);
  const translatedMessage = getTranslatedMessage(apiError);
  try {
    setFormFieldError(form, mappedField, translatedMessage);
    return true;
  } catch {
    return false;
  }
}

export function handleApiError<TFieldValues extends FieldValues = FieldValues>(
  error: unknown,
  options?: HandleErrorOptions<TFieldValues>
): void {
  const apiError = ApiError.from(error);
  const mode: ErrorDisplayMode = options?.mode ?? 'toast';
  if (mode === 'silent') {
    return;
  }
  if (mode === 'form' && options?.form) {
    const handled = handleFormError(apiError, options);
    if (handled && !options.showToastOnFormError) {
      return;
    }
  }
  const translatedMessage = getTranslatedMessage(apiError);
  toast.error(translatedMessage);
}

export function handleFormApiError<TFieldValues extends FieldValues>(
  error: unknown,
  form: UseFormReturn<TFieldValues>,
  fieldMap?: Record<string, Path<TFieldValues>>
): void {
  handleApiError(error, {
    mode: 'form',
    form,
    fieldMap,
    showToastOnFormError: false
  });
}

export function getApiErrorMessage(error: unknown): string {
  const apiError = ApiError.from(error);
  return getTranslatedMessage(apiError);
}

export function getApiError(error: unknown): ApiError {
  return ApiError.from(error);
}
