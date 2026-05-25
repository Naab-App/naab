import { i18n } from '@/integrations/i18n/config';
import {
  ERROR_CODES,
  ERROR_CODE_FORM_FIELD,
  type ErrorCode,
  errorI18nKey,
  readErrorCode
} from '@naab/shared/errors';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { setLocalizedFormError } from '@/utils/common/form-errors';
import type { LocalizedMessageValues } from '@/utils/common/localized-message';

export { isPermissionError } from '@naab/shared/errors';

const DEFAULT_ERROR_MESSAGE = 'errors.default';

const SILENT_TOAST_ERROR_CODES = new Set<ErrorCode>([
  ERROR_CODES.UNAUTHENTICATED
]);

export function shouldSuppressErrorToast(code: ErrorCode | null): boolean {
  return code !== null && SILENT_TOAST_ERROR_CODES.has(code);
}

const OAUTH_ERROR_CODE_TO_TRANSLATION_KEY: Record<string, string> = {
  access_denied: 'errors.oauth.access_denied',
  invalid_request: 'errors.oauth.invalid_request',
  server_error: 'errors.oauth.server_error',
  temporarily_unavailable: 'errors.oauth.temporarily_unavailable'
};

interface ErrorMessageMetadata {
  i18nKey?: string;
  i18nValues?: LocalizedMessageValues;
  message: string;
}

type ErrorDisplayMode = 'toast' | 'form' | 'silent';

type HandleErrorDisplayMode = 'toast' | 'form';

interface HandleErrorOptions<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
> {
  mode?: ErrorDisplayMode;
  form?: UseFormReturn<TFieldValues, unknown, TTransformedValues>;
  fieldMap?: Record<string, string>;
  fieldOverrides?: Partial<Record<ErrorCode, string>>;
  modeOverrides?: Partial<Record<ErrorCode, HandleErrorDisplayMode>>;
  forceToast?: boolean;
  showToastOnFormError?: boolean;
  onUnknown?: (error: unknown) => void;
}

interface HandleErrorResult {
  code: ErrorCode | null;
  message: string | null;
  outcome: 'form' | 'toast' | 'unknown' | 'silent';
}

function translatedMessageFor(
  code: ErrorCode,
  originalError: unknown
): ErrorMessageMetadata {
  const key = errorI18nKey(code);
  const translated = i18n.t(key);

  if (translated && translated !== key) {
    return { message: translated, i18nKey: key };
  }

  console.error(originalError);

  return {
    message: i18n.t(DEFAULT_ERROR_MESSAGE),
    i18nKey: DEFAULT_ERROR_MESSAGE
  };
}

export function getErrorCode(error: unknown): ErrorCode | null {
  return readErrorCode(error);
}

export function getErrorMessage(error: unknown): string {
  return getErrorMessageMetadata(error).message;
}

export function getErrorMessageMetadata(error: unknown): ErrorMessageMetadata {
  const code = readErrorCode(error);

  if (code) {
    return translatedMessageFor(code, error);
  }

  return {
    message: i18n.t(DEFAULT_ERROR_MESSAGE),
    i18nKey: DEFAULT_ERROR_MESSAGE
  };
}

export function getOAuthErrorMessage(
  error: string,
  description?: string | null
): string {
  const translationKey = OAUTH_ERROR_CODE_TO_TRANSLATION_KEY[error];

  return translationKey
    ? i18n.t(translationKey)
    : description || i18n.t('errors.oauth.default');
}

export function handleError<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
>(
  error: unknown,
  options: HandleErrorOptions<TFieldValues, TTransformedValues> = {}
): HandleErrorResult {
  if (options.mode === 'silent') {
    return { code: readErrorCode(error), message: null, outcome: 'silent' };
  }

  const code = readErrorCode(error);

  if (shouldSuppressErrorToast(code)) {
    return { code, message: null, outcome: 'silent' };
  }

  if (!code) {
    if (options.onUnknown) {
      options.onUnknown(error);
    } else {
      toast.error(getErrorMessageMetadata(error).message);
    }

    return { code: null, message: null, outcome: 'unknown' };
  }

  const metadata = translatedMessageFor(code, error);
  const defaultField = ERROR_CODE_FORM_FIELD[code];
  const field =
    options.fieldOverrides?.[code] ??
    (defaultField
      ? (options.fieldMap?.[defaultField] ?? defaultField)
      : undefined);
  const displayMode: HandleErrorDisplayMode =
    options.forceToast || options.mode === 'toast' || !field || !options.form
      ? 'toast'
      : (options.modeOverrides?.[code] ?? 'form');

  if (displayMode === 'form' && options.form && field) {
    const values = options.form.getValues() as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(values, field)) {
      try {
        setLocalizedFormError(options.form, field as Path<TFieldValues>, {
          type: 'server',
          message: metadata.message,
          i18nKey: metadata.i18nKey
        });

        if (options.showToastOnFormError) {
          toast.error(metadata.message);
        }

        return { code, message: metadata.message, outcome: 'form' };
      } catch {
        void 0;
      }
    } else if (import.meta.env.DEV) {
      console.warn(
        `[handleError] ${code} -> "${field}" is not registered; falling back to toast.`
      );
    }
  }

  toast.error(metadata.message);

  return { code, message: metadata.message, outcome: 'toast' };
}
