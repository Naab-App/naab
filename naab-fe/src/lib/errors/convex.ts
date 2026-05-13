import { i18n } from '@/integrations/i18n/config';
import { DEFAULT_ERROR_MESSAGE } from '@/lib/errors/catalog';
import { handleAppError } from '@/lib/errors/handle-app-error';
import type { AppErrorMessageMetadata } from '@/lib/errors/types';
import {
  ERROR_CODES,
  type ErrorCode,
  isKnownErrorCode
} from '@naab/shared/errors';
import { ConvexError } from 'convex/values';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { setLocalizedFormError } from '@/utils/common/form-errors';

export { ERROR_CODES, type ErrorCode } from '@naab/shared/errors';

export type ConvexErrorDisplayMode = 'toast' | 'form';

type ConvexFormFields = Partial<Record<ErrorCode, string>>;

const CONVEX_FORM_FIELD: ConvexFormFields = {
  [ERROR_CODES.INVALID_CREDENTIALS]: 'email',
  [ERROR_CODES.INVALID_VERIFICATION_CODE]: 'code',
  [ERROR_CODES.EMAIL_REQUIRED]: 'email',
  [ERROR_CODES.FIRST_NAME_REQUIRED]: 'firstName',
  [ERROR_CODES.LAST_NAME_REQUIRED]: 'lastName',
  [ERROR_CODES.NAME_LENGTH_INVALID]: 'firstName',
  [ERROR_CODES.PASSWORD_REQUIRED]: 'password',
  [ERROR_CODES.PASSWORD_TOO_SHORT]: 'password',
  [ERROR_CODES.NEW_PASSWORD_REQUIRED]: 'password',
  [ERROR_CODES.ACCOUNT_ALREADY_EXISTS]: 'email',
  [ERROR_CODES.ACCOUNT_DISABLED]: 'email',
  [ERROR_CODES.CANNOT_INVITE_AS_OWNER]: 'roleId',
  [ERROR_CODES.CANNOT_INVITE_SELF]: 'email',
  [ERROR_CODES.USER_NOT_FOUND]: 'email',
  [ERROR_CODES.CLINIC_SLUG_TAKEN]: 'slug',
  [ERROR_CODES.BRANCH_NAME_TAKEN]: 'name',
  [ERROR_CODES.BRANCH_CODE_TAKEN]: 'code',
  [ERROR_CODES.ROLE_NAME_TAKEN]: 'name',
  [ERROR_CODES.TREATMENT_NAME_TAKEN]: 'name',
  [ERROR_CODES.TREATMENT_CODE_TAKEN]: 'code',
  [ERROR_CODES.ALREADY_A_CLINIC_MEMBER]: 'email',
  [ERROR_CODES.ALREADY_INVITED_TO_CLINIC]: 'email',
  [ERROR_CODES.ROLE_NAME_LENGTH_INVALID]: 'name',
  [ERROR_CODES.ROLE_DESCRIPTION_TOO_LONG]: 'description',
  [ERROR_CODES.TREATMENT_NAME_REQUIRED]: 'name',
  [ERROR_CODES.TREATMENT_PRICE_INVALID]: 'price',
  [ERROR_CODES.TREATMENT_COLOR_INVALID]: 'color',
  [ERROR_CODES.TREATMENT_SORT_ORDER_INVALID]: 'sortOrder',
  [ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED]: 'drugName',
  [ERROR_CODES.MEDICINE_TEMPLATE_MEDICATIONS_REQUIRED]: 'drugName',
  [ERROR_CODES.INVOICE_OVERPAYMENT]: 'amount'
};

const keyFor = (code: ErrorCode) => `errors.convex.${code}` as const;

function convexTranslatedMessageFor(
  code: ErrorCode,
  originalError: unknown
): AppErrorMessageMetadata {
  const key = keyFor(code);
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

export interface HandleConvexErrorOptions<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
> {
  form?: UseFormReturn<TFieldValues, unknown, TTransformedValues>;
  fieldMap?: Record<string, string>;
  fieldOverrides?: Partial<Record<ErrorCode, string>>;
  modeOverrides?: Partial<Record<ErrorCode, ConvexErrorDisplayMode>>;
  forceToast?: boolean;
  showToastOnFormError?: boolean;
  onUnknown?: (error: unknown) => void;
}

export interface HandleConvexErrorResult {
  code: ErrorCode | null;
  message: string | null;
  outcome: 'form' | 'toast' | 'unknown';
}

function dataCode(error: unknown): unknown {
  if (!error || typeof error !== 'object') {
    return undefined;
  }

  const data = (error as { data?: unknown }).data;

  return data && typeof data === 'object' && !Array.isArray(data)
    ? (data as { code?: unknown }).code
    : data;
}

export function isPermissionError(error: unknown): boolean {
  return (
    !!error &&
    typeof error === 'object' &&
    ((error as { isPermissionError?: boolean }).isPermissionError === true ||
      dataCode(error) === ERROR_CODES.INSUFFICIENT_PERMISSIONS)
  );
}

export function isConvexAppError(
  error: unknown
): error is ConvexError<{ code: ErrorCode }> {
  return error instanceof ConvexError && isKnownErrorCode(dataCode(error));
}

export function readConvexErrorCode(error: unknown): ErrorCode | null {
  return isConvexAppError(error) ? error.data.code : null;
}

export function translateConvexErrorCode(code: ErrorCode): string {
  const key = keyFor(code);
  const translated = i18n.t(key);

  if (translated && translated !== key) {
    return translated;
  }

  return i18n.t(DEFAULT_ERROR_MESSAGE);
}

export function handleConvexError<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
>(
  error: unknown,
  options: HandleConvexErrorOptions<TFieldValues, TTransformedValues> = {}
): HandleConvexErrorResult {
  const code = readConvexErrorCode(error);

  if (!code) {
    if (options.onUnknown) {
      options.onUnknown(error);
    } else {
      handleAppError(error, {
        mode: options.form ? 'form' : 'toast',
        form: options.form,
        fieldMap: options.fieldMap as
          | Record<string, Path<TFieldValues>>
          | undefined,
        showToastOnFormError: false
      });
    }

    return { code: null, message: null, outcome: 'unknown' };
  }

  const { message, i18nKey } = convexTranslatedMessageFor(code, error);
  const defaultField = CONVEX_FORM_FIELD[code];
  const field =
    options.fieldOverrides?.[code] ??
    (defaultField
      ? (options.fieldMap?.[defaultField] ?? defaultField)
      : undefined);
  const mode =
    options.forceToast || !field
      ? 'toast'
      : (options.modeOverrides?.[code] ?? 'form');

  if (mode === 'form' && options.form && field) {
    const values = options.form.getValues() as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(values, field)) {
      try {
        setLocalizedFormError(options.form, field as Path<TFieldValues>, {
          type: 'server',
          message,
          i18nKey
        });

        if (options.showToastOnFormError) {
          toast.error(message);
        }

        return { code, message, outcome: 'form' };
      } catch {
        void 0;
      }
    } else if (import.meta.env.DEV) {
      console.warn(
        `[handleConvexError] ${code} -> "${field}" is not registered; falling back to toast.`
      );
    }
  }

  toast.error(message);

  return { code, message, outcome: 'toast' };
}
