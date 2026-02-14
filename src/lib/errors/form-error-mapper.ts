import { i18n } from '@/integrations/i18n/config';
import { ApiError } from '@/lib/errors/api-error';
import { getErrorTranslation } from '@/lib/errors/error-mapper';
import { sanitizeErrorMessage } from '@/lib/errors/message-sanitizer';

export function mapErrorToFormFields(
  error: unknown,
  fieldMap?: Record<string, string>
): { fields: Record<string, string> } | null {
  const apiError = error instanceof ApiError ? error : ApiError.from(error);
  const result: Record<string, string> = {};

  const issues = apiError.details?.issues;
  if (issues && issues.length > 0) {
    let anyFieldSet = false;
    for (const issue of issues) {
      if (!issue.field) continue;
      const mappedField = fieldMap?.[issue.field] ?? issue.field;
      const message =
        issue.message ||
        getErrorTranslation(i18n.t.bind(i18n), apiError.getCode());
      result[mappedField] = message;
      anyFieldSet = true;
    }
    if (anyFieldSet) return { fields: result };
  }

  const errorField = apiError.getField();
  if (!errorField) return null;

  const mappedField = fieldMap?.[errorField] ?? errorField;
  const translatedMessage = getErrorTranslation(
    i18n.t.bind(i18n),
    apiError.getCode()
  );
  result[mappedField] = translatedMessage;

  return { fields: result };
}

export interface FormErrorResult {
  hasFieldError: boolean;
  field: string | undefined;
  translatedMessage: string;
  code: string;
}

export function extractFormError(error: unknown): FormErrorResult {
  const apiError = error instanceof ApiError ? error : ApiError.from(error);

  let translatedMessage = getErrorTranslation(
    i18n.t.bind(i18n),
    apiError.getCode()
  );

  if (translatedMessage === i18n.t('errors.default') && apiError.message) {
    const sanitized = sanitizeErrorMessage(apiError.message);
    if (sanitized) {
      translatedMessage = sanitized;
    }
  }

  return {
    hasFieldError: apiError.hasField(),
    field: apiError.getField(),
    translatedMessage,
    code: apiError.getCode()
  };
}
