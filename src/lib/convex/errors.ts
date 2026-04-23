import { i18n } from '@/integrations/i18n/config';
import { ERROR_CODES, type ErrorCode, isKnownErrorCode } from '@shared/errors';
import { ConvexError } from 'convex/values';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { setLocalizedFormError } from '@/utils/common/form-errors';
import {
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

export type ConvexErrorDisplayMode = 'toast' | 'form';

export interface ConvexErrorMapping {
  mode: ConvexErrorDisplayMode;
  field?: string;
  i18nKey: string;
}

export function isPermissionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const candidate = error as {
    data?: unknown;
    isPermissionError?: boolean;
    status?: number;
  };

  return (
    candidate.isPermissionError === true ||
    candidate.status === 403 ||
    candidate.data === ERROR_CODES.INSUFFICIENT_PERMISSIONS
  );
}

/**
 * To add a new code with custom UX (form field vs toast):
 *   1. Add it to `/Naab/shared/errors.ts`.
 *   2. Prefer adding an entry here; unknown codes fall back to toast + `errors.convex.<CODE>`.
 *   3. Add a translation under `errors.convex.<CODE>` in every locale file.
 */
const CONVEX_ERROR_MAPPING: Partial<Record<ErrorCode, ConvexErrorMapping>> = {
  // ── Auth ─────────────────────────────────────────────────────────
  [ERROR_CODES.UNAUTHENTICATED]: {
    mode: 'toast',
    i18nKey: 'errors.convex.UNAUTHENTICATED'
  },
  [ERROR_CODES.INVALID_CREDENTIALS]: {
    mode: 'form',
    field: 'email',
    i18nKey: 'errors.convex.INVALID_CREDENTIALS'
  },
  [ERROR_CODES.INVALID_VERIFICATION_CODE]: {
    mode: 'form',
    field: 'code',
    i18nKey: 'errors.convex.INVALID_VERIFICATION_CODE'
  },
  [ERROR_CODES.INVALID_AUTH_FLOW]: {
    mode: 'toast',
    i18nKey: 'errors.convex.INVALID_AUTH_FLOW'
  },
  [ERROR_CODES.EMAIL_REQUIRED]: {
    mode: 'form',
    field: 'email',
    i18nKey: 'errors.convex.EMAIL_REQUIRED'
  },
  [ERROR_CODES.FIRST_NAME_REQUIRED]: {
    mode: 'form',
    field: 'firstName',
    i18nKey: 'errors.convex.FIRST_NAME_REQUIRED'
  },
  [ERROR_CODES.LAST_NAME_REQUIRED]: {
    mode: 'form',
    field: 'lastName',
    i18nKey: 'errors.convex.LAST_NAME_REQUIRED'
  },
  [ERROR_CODES.PASSWORD_REQUIRED]: {
    mode: 'form',
    field: 'password',
    i18nKey: 'errors.convex.PASSWORD_REQUIRED'
  },
  [ERROR_CODES.PASSWORD_TOO_SHORT]: {
    mode: 'form',
    field: 'password',
    i18nKey: 'errors.convex.PASSWORD_TOO_SHORT'
  },
  [ERROR_CODES.NEW_PASSWORD_REQUIRED]: {
    mode: 'form',
    field: 'password',
    i18nKey: 'errors.convex.NEW_PASSWORD_REQUIRED'
  },
  [ERROR_CODES.EMAIL_NOT_VERIFIED]: {
    mode: 'toast',
    i18nKey: 'errors.convex.EMAIL_NOT_VERIFIED'
  },

  // ── OAuth ────────────────────────────────────────────────────────
  [ERROR_CODES.GOOGLE_ID_TOKEN_REQUIRED]: {
    mode: 'toast',
    i18nKey: 'errors.convex.GOOGLE_ID_TOKEN_REQUIRED'
  },
  [ERROR_CODES.INVALID_GOOGLE_CREDENTIAL]: {
    mode: 'toast',
    i18nKey: 'errors.convex.INVALID_GOOGLE_CREDENTIAL'
  },

  // ── Authorization / RBAC ─────────────────────────────────────────
  [ERROR_CODES.INSUFFICIENT_PERMISSIONS]: {
    mode: 'toast',
    i18nKey: 'errors.convex.INSUFFICIENT_PERMISSIONS'
  },
  [ERROR_CODES.NOT_A_CLINIC_MEMBER]: {
    mode: 'toast',
    i18nKey: 'errors.convex.NOT_A_CLINIC_MEMBER'
  },
  [ERROR_CODES.UNKNOWN_PERMISSION]: {
    mode: 'toast',
    i18nKey: 'errors.convex.UNKNOWN_PERMISSION'
  },
  [ERROR_CODES.OWNER_ROLE_LOCKED]: {
    mode: 'toast',
    i18nKey: 'errors.convex.OWNER_ROLE_LOCKED'
  },
  [ERROR_CODES.OWNER_MEMBERSHIP_LOCKED]: {
    mode: 'toast',
    i18nKey: 'errors.convex.OWNER_MEMBERSHIP_LOCKED'
  },
  [ERROR_CODES.SYSTEM_ROLE_LOCKED]: {
    mode: 'toast',
    i18nKey: 'errors.convex.SYSTEM_ROLE_LOCKED'
  },
  [ERROR_CODES.CANNOT_INVITE_AS_OWNER]: {
    mode: 'form',
    field: 'roleId',
    i18nKey: 'errors.convex.CANNOT_INVITE_AS_OWNER'
  },
  [ERROR_CODES.CANNOT_INVITE_SELF]: {
    mode: 'form',
    field: 'email',
    i18nKey: 'errors.convex.CANNOT_INVITE_SELF'
  },

  // ── Not found ────────────────────────────────────────────────────
  [ERROR_CODES.CLINIC_NOT_FOUND]: {
    mode: 'toast',
    i18nKey: 'errors.convex.CLINIC_NOT_FOUND'
  },
  [ERROR_CODES.CLINIC_MEMBER_NOT_FOUND]: {
    mode: 'toast',
    i18nKey: 'errors.convex.CLINIC_MEMBER_NOT_FOUND'
  },
  [ERROR_CODES.ROLE_NOT_FOUND]: {
    mode: 'toast',
    i18nKey: 'errors.convex.ROLE_NOT_FOUND'
  },
  [ERROR_CODES.PERMISSION_NOT_FOUND]: {
    mode: 'toast',
    i18nKey: 'errors.convex.PERMISSION_NOT_FOUND'
  },
  [ERROR_CODES.NOTIFICATION_NOT_FOUND]: {
    mode: 'toast',
    i18nKey: 'errors.convex.NOTIFICATION_NOT_FOUND'
  },
  [ERROR_CODES.USER_NOT_FOUND]: {
    mode: 'form',
    field: 'email',
    i18nKey: 'errors.convex.USER_NOT_FOUND'
  },
  [ERROR_CODES.INVITATION_NOT_FOUND]: {
    mode: 'toast',
    i18nKey: 'errors.convex.INVITATION_NOT_FOUND'
  },

  // ── Conflict / state ─────────────────────────────────────────────
  [ERROR_CODES.CLINIC_SLUG_TAKEN]: {
    mode: 'form',
    field: 'slug',
    i18nKey: 'errors.convex.CLINIC_SLUG_TAKEN'
  },
  [ERROR_CODES.ROLE_NAME_TAKEN]: {
    mode: 'form',
    field: 'name',
    i18nKey: 'errors.convex.ROLE_NAME_TAKEN'
  },
  [ERROR_CODES.ROLE_ASSIGNED_TO_MEMBERS]: {
    mode: 'toast',
    i18nKey: 'errors.convex.ROLE_ASSIGNED_TO_MEMBERS'
  },
  [ERROR_CODES.TREATMENT_NAME_TAKEN]: {
    mode: 'form',
    field: 'name',
    i18nKey: 'errors.convex.TREATMENT_NAME_TAKEN'
  },
  [ERROR_CODES.TREATMENT_CODE_TAKEN]: {
    mode: 'form',
    field: 'code',
    i18nKey: 'errors.convex.TREATMENT_CODE_TAKEN'
  },
  [ERROR_CODES.SUBSCRIPTION_TRIAL_ALREADY_USED]: {
    mode: 'toast',
    i18nKey: 'errors.convex.SUBSCRIPTION_TRIAL_ALREADY_USED'
  },
  [ERROR_CODES.ALREADY_A_CLINIC_MEMBER]: {
    mode: 'form',
    field: 'email',
    i18nKey: 'errors.convex.ALREADY_A_CLINIC_MEMBER'
  },
  [ERROR_CODES.ALREADY_INVITED_TO_CLINIC]: {
    mode: 'form',
    field: 'email',
    i18nKey: 'errors.convex.ALREADY_INVITED_TO_CLINIC'
  },
  [ERROR_CODES.INVITATION_NOT_PENDING]: {
    mode: 'toast',
    i18nKey: 'errors.convex.INVITATION_NOT_PENDING'
  },

  // ── Validation ───────────────────────────────────────────────────
  [ERROR_CODES.ROLE_NAME_LENGTH_INVALID]: {
    mode: 'form',
    field: 'name',
    i18nKey: 'errors.convex.ROLE_NAME_LENGTH_INVALID'
  },
  [ERROR_CODES.ROLE_DESCRIPTION_TOO_LONG]: {
    mode: 'form',
    field: 'description',
    i18nKey: 'errors.convex.ROLE_DESCRIPTION_TOO_LONG'
  },
  [ERROR_CODES.TREATMENT_NAME_REQUIRED]: {
    mode: 'form',
    field: 'name',
    i18nKey: 'errors.convex.TREATMENT_NAME_REQUIRED'
  },
  [ERROR_CODES.TREATMENT_PRICE_INVALID]: {
    mode: 'form',
    field: 'price',
    i18nKey: 'errors.convex.TREATMENT_PRICE_INVALID'
  },
  [ERROR_CODES.TREATMENT_COLOR_INVALID]: {
    mode: 'form',
    field: 'color',
    i18nKey: 'errors.convex.TREATMENT_COLOR_INVALID'
  },
  [ERROR_CODES.TREATMENT_SORT_ORDER_INVALID]: {
    mode: 'form',
    field: 'sortOrder',
    i18nKey: 'errors.convex.TREATMENT_SORT_ORDER_INVALID'
  },
  [ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED]: {
    mode: 'form',
    field: 'drugName',
    i18nKey: 'errors.convex.MEDICINE_TEMPLATE_NAME_REQUIRED'
  },
  [ERROR_CODES.MEDICINE_TEMPLATE_MEDICATIONS_REQUIRED]: {
    mode: 'form',
    field: 'drugName',
    i18nKey: 'errors.convex.MEDICINE_TEMPLATE_MEDICATIONS_REQUIRED'
  },
  [ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND]: {
    mode: 'toast',
    i18nKey: 'errors.convex.MEDICINE_TEMPLATE_NOT_FOUND'
  },
  [ERROR_CODES.ROLE_DOES_NOT_BELONG_TO_CLINIC]: {
    mode: 'toast',
    i18nKey: 'errors.convex.ROLE_DOES_NOT_BELONG_TO_CLINIC'
  },

  // ── Server ───────────────────────────────────────────────────────
  [ERROR_CODES.INTERNAL]: {
    mode: 'toast',
    i18nKey: 'errors.convex.INTERNAL'
  }
};

function resolveConvexErrorMapping(code: ErrorCode): ConvexErrorMapping {
  return (
    CONVEX_ERROR_MAPPING[code] ?? {
      mode: 'toast',
      i18nKey: `errors.convex.${code}` as const
    }
  );
}

export function isConvexAppError(
  error: unknown
): error is ConvexError<{ code: ErrorCode }> {
  if (!(error instanceof ConvexError)) {
    return false;
  }

  const data = (error.data ?? null) as { code?: unknown } | null;

  return isKnownErrorCode(data?.code);
}

export function readConvexErrorCode(error: unknown): ErrorCode | null {
  return isConvexAppError(error) ? (error.data.code as ErrorCode) : null;
}

export function translateConvexErrorCode(code: ErrorCode): string {
  return i18n.t(resolveConvexErrorMapping(code).i18nKey);
}

export interface HandleConvexErrorOptions<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
> {
  form?: UseFormReturn<TFieldValues, unknown, TTransformedValues>;
  /**
   * Re-route by the mapping's default field name. E.g. `{ code: 'otp' }`
   * sends every code mapped to `code` into the form's `otp` field instead.
   */
  fieldMap?: Record<string, string>;
  /** Re-route by error code. Takes precedence over `fieldMap`. */
  fieldOverrides?: Partial<Record<ErrorCode, string>>;
  /** Override the mapping's preferred mode for specific codes. */
  modeOverrides?: Partial<Record<ErrorCode, ConvexErrorDisplayMode>>;
  /** Force toast mode for every code. */
  forceToast?: boolean;
  /** Show a toast in addition to the form-field binding. */
  showToastOnFormError?: boolean;
  /**
   * Handler for non-`AppError` values. Defaults to `handleFormApiError` when
   * `form` is set, otherwise `handleApiError`, to preserve behaviour for
   * network / unknown failures.
   */
  onUnknown?: (error: unknown) => void;
}

export interface HandleConvexErrorResult {
  code: ErrorCode | null;
  message: string | null;
  outcome: 'form' | 'toast' | 'unknown';
}

export function handleConvexError<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
>(
  error: unknown,
  options: HandleConvexErrorOptions<TFieldValues, TTransformedValues> = {}
): HandleConvexErrorResult {
  const code = readConvexErrorCode(error);

  if (code === null) {
    if (options.onUnknown) {
      options.onUnknown(error);
    } else if (options.form) {
      handleFormApiError(
        error,
        options.form,
        options.fieldMap as Record<string, Path<TFieldValues>> | undefined
      );
    } else {
      handleApiError(error);
    }

    return { code: null, message: null, outcome: 'unknown' };
  }

  const mapping = resolveConvexErrorMapping(code);
  const message = i18n.t(mapping.i18nKey);
  const effectiveMode: ConvexErrorDisplayMode = options.forceToast
    ? 'toast'
    : (options.modeOverrides?.[code] ?? mapping.mode);
  const resolvedField =
    options.fieldOverrides?.[code] ??
    (mapping.field !== undefined
      ? (options.fieldMap?.[mapping.field] ?? mapping.field)
      : undefined);

  const shouldBindToForm =
    effectiveMode === 'form' &&
    options.form !== undefined &&
    resolvedField !== undefined;

  if (shouldBindToForm && options.form && resolvedField) {
    if (!isFieldRegistered(options.form, resolvedField)) {
      logUnregisteredFieldWarning(code, resolvedField);
      toast.error(message);

      return { code, message, outcome: 'toast' };
    }

    const fieldPath = resolvedField as Path<TFieldValues>;

    try {
      setLocalizedFormError(options.form, fieldPath, {
        type: 'server',
        message,
        i18nKey: mapping.i18nKey
      });

      if (options.showToastOnFormError) {
        toast.error(message);
      }

      return { code, message, outcome: 'form' };
    } catch {
      // Fall through to toast on unexpected form-binding failures.
    }
  }

  toast.error(message);

  return { code, message, outcome: 'toast' };
}

function isFieldRegistered<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues
>(
  form: UseFormReturn<TFieldValues, unknown, TTransformedValues>,
  field: string
): boolean {
  const values = form.getValues() as Record<string, unknown>;

  return Object.prototype.hasOwnProperty.call(values, field);
}

function logUnregisteredFieldWarning(code: ErrorCode, field: string): void {
  if (import.meta.env.DEV) {
    console.warn(
      `[handleConvexError] ${code} -> "${field}" but that field is not on the ` +
        `current form; falling back to toast. Pass modeOverrides or ` +
        `fieldOverrides to route this code explicitly.`
    );
  }
}
