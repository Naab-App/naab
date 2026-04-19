import { getDefaultErrorKey, getEndpointErrorKey } from '@/config/api-errors';
import { i18n } from '@/integrations/i18n/config';
import { ApiError } from '@/lib/errors/api-error';
import {
  DEFAULT_ERROR_MESSAGE,
  ERROR_CODE_TO_DEFAULT_FIELD,
  ERROR_CODE_TO_I18N_KEY
} from '@/lib/errors/constants';
import { getErrorTranslation } from '@/lib/errors/error-mapper';
import { sanitizeErrorMessage } from '@/lib/errors/message-sanitizer';
import type { ErrorDisplayMode, HandleErrorOptions } from '@/lib/errors/types';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { setLocalizedFormError } from '@/utils/common/form-errors';
import type { LocalizedMessageValues } from '@/utils/common/localized-message';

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
  const t = i18n.t.bind(i18n);
  const code = apiError.getCode();

  if (code && ERROR_CODE_TO_I18N_KEY[code]) {
    const translated = getErrorTranslation(t, code);
    if (translated && translated !== t(DEFAULT_ERROR_MESSAGE)) {
      return translated;
    }
  }

  const endpoint = apiError.getEndpoint();
  const status = apiError.getStatus();
  if (endpoint && status) {
    const endpointKey = getEndpointErrorKey(endpoint, status);
    if (endpointKey) {
      const translated = t(endpointKey);
      if (translated && translated !== endpointKey) {
        return translated;
      }
    }
  }

  if (status) {
    const defaultKey = getDefaultErrorKey(status);
    if (defaultKey) {
      const translated = t(defaultKey);
      if (translated && translated !== defaultKey) {
        return translated;
      }
    }
  }

  const translated = getErrorTranslation(t, code);
  if (translated && translated !== t(DEFAULT_ERROR_MESSAGE)) {
    return translated;
  }

  if (apiError.message && apiError.message !== 'An error occurred') {
    const sanitized = sanitizeErrorMessage(apiError.message);
    if (sanitized) {
      return sanitized;
    }
  }

  return t(DEFAULT_ERROR_MESSAGE);
}

export interface ApiErrorMessageMetadata {
  i18nKey?: string;
  i18nValues?: LocalizedMessageValues;
  message: string;
}

function getTranslatedMessageMetadata(
  apiError: ApiError
): ApiErrorMessageMetadata {
  const t = i18n.t.bind(i18n);
  const code = apiError.getCode();

  if (code && ERROR_CODE_TO_I18N_KEY[code]) {
    const i18nKey = ERROR_CODE_TO_I18N_KEY[code];
    const translated = t(i18nKey);
    if (translated && translated !== i18nKey) {
      return {
        message: translated,
        i18nKey
      };
    }
  }

  const endpoint = apiError.getEndpoint();
  const status = apiError.getStatus();
  if (endpoint && status) {
    const endpointKey = getEndpointErrorKey(endpoint, status);
    if (endpointKey) {
      const translated = t(endpointKey);
      if (translated && translated !== endpointKey) {
        return {
          message: translated,
          i18nKey: endpointKey
        };
      }
    }
  }

  if (status) {
    const defaultKey = getDefaultErrorKey(status);
    if (defaultKey) {
      const translated = t(defaultKey);
      if (translated && translated !== defaultKey) {
        return {
          message: translated,
          i18nKey: defaultKey
        };
      }
    }
  }

  const translated = getErrorTranslation(t, code);
  if (translated && translated !== t(DEFAULT_ERROR_MESSAGE)) {
    return {
      message: translated,
      i18nKey: code ? ERROR_CODE_TO_I18N_KEY[code] : undefined
    };
  }

  if (apiError.message && apiError.message !== 'An error occurred') {
    const sanitized = sanitizeErrorMessage(apiError.message);
    if (sanitized) {
      return {
        message: sanitized
      };
    }
  }

  return {
    message: t(DEFAULT_ERROR_MESSAGE),
    i18nKey: DEFAULT_ERROR_MESSAGE
  };
}

function isRateLimitStatus(apiError: ApiError): boolean {
  return apiError.getStatus() === 429 || apiError.isRateLimitError();
}

function getFieldForErrorCode(code: string): string | undefined {
  return ERROR_CODE_TO_DEFAULT_FIELD[code];
}

function setFormFieldError<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues
>(
  form: UseFormReturn<TFieldValues, unknown, TTransformedValues>,
  field: Path<TFieldValues>,
  metadata: ApiErrorMessageMetadata
): void {
  setLocalizedFormError(form, field, {
    type: 'server',
    message: metadata.message,
    i18nKey: metadata.i18nKey,
    i18nValues: metadata.i18nValues
  });
}

function handleFormError<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues
>(
  apiError: ApiError,
  options: HandleErrorOptions<TFieldValues, TTransformedValues>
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
  const translatedMessageMetadata = getTranslatedMessageMetadata(apiError);
  try {
    setFormFieldError(form, mappedField, translatedMessageMetadata);

    return true;
  } catch {
    return false;
  }
}

export function handleApiError<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
>(
  error: unknown,
  options?: HandleErrorOptions<TFieldValues, TTransformedValues>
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

  if (isRateLimitStatus(apiError)) {
    return;
  }

  toast.error(translatedMessage);
}

export function handleFormApiError<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
>(
  error: unknown,
  form: UseFormReturn<TFieldValues, unknown, TTransformedValues>,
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

export function getApiErrorMessageMetadata(
  error: unknown
): ApiErrorMessageMetadata {
  const apiError = ApiError.from(error);

  return getTranslatedMessageMetadata(apiError);
}

export function getApiError(error: unknown): ApiError {
  return ApiError.from(error);
}
