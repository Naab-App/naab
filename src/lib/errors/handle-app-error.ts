import { i18n } from '@/integrations/i18n/config';
import { AppError } from '@/lib/errors/app-error';
import {
  DEFAULT_ERROR_MESSAGE,
  ERROR_CODE_TO_DEFAULT_FIELD,
  getErrorCodeI18nKey
} from '@/lib/errors/catalog';
import { sanitizeErrorMessage } from '@/lib/errors/message-sanitizer';
import type {
  AppErrorMessageMetadata,
  ErrorDisplayMode,
  HandleErrorOptions
} from '@/lib/errors/types';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { setLocalizedFormError } from '@/utils/common/form-errors';

export type { AppErrorMessageMetadata } from '@/lib/errors/types';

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

function translatedKey(
  key: string | undefined
): AppErrorMessageMetadata | null {
  if (!key) {
    return null;
  }

  const translated = i18n.t(key);

  return translated && translated !== key
    ? { message: translated, i18nKey: key }
    : null;
}

function getTranslatedMessage(appError: AppError): string {
  return getTranslatedMessageMetadata(appError).message;
}

function getTranslatedMessageMetadata(
  appError: AppError
): AppErrorMessageMetadata {
  const code = appError.getCode();
  const codeMetadata = translatedKey(getErrorCodeI18nKey(code));
  if (codeMetadata) return codeMetadata;

  if (appError.message && appError.message !== 'An error occurred') {
    const sanitized = sanitizeErrorMessage(appError.message);
    if (sanitized) {
      return {
        message: sanitized
      };
    }
  }

  return {
    message: i18n.t(DEFAULT_ERROR_MESSAGE),
    i18nKey: DEFAULT_ERROR_MESSAGE
  };
}

function handleFormError<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues
>(
  appError: AppError,
  options: HandleErrorOptions<TFieldValues, TTransformedValues>
): boolean {
  if (!options.form) return false;
  const form = options.form;
  const fieldMap = options.fieldMap;
  const errorField =
    appError.getField() ?? ERROR_CODE_TO_DEFAULT_FIELD[appError.getCode()];
  if (!errorField) return false;
  const mappedField =
    fieldMap?.[errorField] ?? (errorField as Path<TFieldValues>);
  const translatedMessageMetadata = getTranslatedMessageMetadata(appError);
  try {
    setLocalizedFormError(form, mappedField, {
      type: 'server',
      message: translatedMessageMetadata.message,
      i18nKey: translatedMessageMetadata.i18nKey,
      i18nValues: translatedMessageMetadata.i18nValues
    });

    return true;
  } catch {
    return false;
  }
}

export function handleAppError<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
>(
  error: unknown,
  options?: HandleErrorOptions<TFieldValues, TTransformedValues>
): void {
  const appError = AppError.from(error);
  const mode: ErrorDisplayMode = options?.mode ?? 'toast';
  if (mode === 'silent') {
    return;
  }
  if (mode === 'form' && options?.form) {
    const handled = handleFormError(appError, options);
    if (handled && !options.showToastOnFormError) {
      return;
    }
  }
  toast.error(getTranslatedMessage(appError));
}

export function handleFormAppError<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
>(
  error: unknown,
  form: UseFormReturn<TFieldValues, unknown, TTransformedValues>,
  fieldMap?: Record<string, Path<TFieldValues>>
): void {
  handleAppError(error, {
    mode: 'form',
    form,
    fieldMap,
    showToastOnFormError: false
  });
}

export function getAppErrorMessage(error: unknown): string {
  return getTranslatedMessage(AppError.from(error));
}

export function getAppErrorMessageMetadata(
  error: unknown
): AppErrorMessageMetadata {
  return getTranslatedMessageMetadata(AppError.from(error));
}

export function getAppError(error: unknown): AppError {
  return AppError.from(error);
}
