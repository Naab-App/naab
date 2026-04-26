import type { ApiErrorMessageMetadata } from '@/@types/common/utils/handle-api-error';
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

export type { ApiErrorMessageMetadata } from '@/@types/common/utils/handle-api-error';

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

  return translationKey
    ? i18n.t(translationKey)
    : description || i18n.t('errors.oauth.default');
}

function resolveTranslatedKey(
  key: string | undefined,
  t: typeof i18n.t
): ApiErrorMessageMetadata | null {
  if (!key) {
    return null;
  }

  const translated = t(key);

  return translated && translated !== key
    ? { message: translated, i18nKey: key }
    : null;
}

function getTranslatedMessage(apiError: ApiError): string {
  return getTranslatedMessageMetadata(apiError).message;
}

function getTranslatedMessageMetadata(
  apiError: ApiError
): ApiErrorMessageMetadata {
  const t = i18n.t.bind(i18n);
  const code = apiError.getCode();

  const codeMetadata = resolveTranslatedKey(
    code ? ERROR_CODE_TO_I18N_KEY[code] : undefined,
    t
  );
  if (codeMetadata) return codeMetadata;

  const endpoint = apiError.getEndpoint();
  const status = apiError.getStatus();
  if (endpoint && status) {
    const endpointMetadata = resolveTranslatedKey(
      getEndpointErrorKey(endpoint, status),
      t
    );
    if (endpointMetadata) return endpointMetadata;
  }

  if (status) {
    const defaultMetadata = resolveTranslatedKey(getDefaultErrorKey(status), t);
    if (defaultMetadata) return defaultMetadata;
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
  const errorField =
    apiError.getField() ?? ERROR_CODE_TO_DEFAULT_FIELD[apiError.getCode()];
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
  toast.error(getTranslatedMessage(apiError));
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
  return getTranslatedMessage(ApiError.from(error));
}

export function getApiErrorMessageMetadata(
  error: unknown
): ApiErrorMessageMetadata {
  return getTranslatedMessageMetadata(ApiError.from(error));
}

export function getApiError(error: unknown): ApiError {
  return ApiError.from(error);
}
