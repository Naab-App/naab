import { i18n } from '@/integrations/i18n';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import { ApiError } from './api-error';
import { getErrorTranslation } from './error-mapper';
import { sanitizeErrorMessage } from './message-sanitizer';

export function mapErrorToForm<TFieldValues extends FieldValues>(
  error: unknown,
  form: UseFormReturn<TFieldValues>,
  fieldMap?: Record<string, Path<TFieldValues>>
): boolean {
  const apiError = error instanceof ApiError ? error : ApiError.from(error);
  const issues = apiError.details?.issues;
  if (issues && issues.length > 0) {
    let anyFieldSet = false;
    for (const issue of issues) {
      if (!issue.field) continue;
      const mappedField =
        fieldMap?.[issue.field] ?? (issue.field as Path<TFieldValues>);
      const message =
        issue.message || getErrorTranslation(i18n.t.bind(i18n), apiError.getCode());
      try {
        form.setError(mappedField, { type: 'server', message });
        anyFieldSet = true;
      } catch {
        void 0;
      }
    }
    if (anyFieldSet) return true;
  }
  const errorField = apiError.getField();
  if (!errorField) return false;
  const mappedField =
    fieldMap?.[errorField] ?? (errorField as Path<TFieldValues>);
  const translatedMessage = getErrorTranslation(
    i18n.t.bind(i18n),
    apiError.getCode()
  );
  try {
    form.setError(mappedField, { type: 'server', message: translatedMessage });
    return true;
  } catch {
    return false;
  }
}

export function setFormError<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  field: Path<TFieldValues>,
  message: string
): void {
  form.setError(field, { type: 'server', message });
}

export function setRootFormError<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  message: string
): void {
  form.setError('root' as Path<TFieldValues>, { type: 'server', message });
}

export function clearServerErrors<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  fields?: Array<Path<TFieldValues>>
): void {
  const errors = form.formState.errors;
  const fieldsToCheck =
    fields ?? (Object.keys(errors) as Array<Path<TFieldValues>>);
  for (const field of fieldsToCheck) {
    const error = errors[field as keyof typeof errors];
    if (error && (error as { type?: string }).type === 'server') {
      form.clearErrors(field);
    }
  }
}

export interface FormErrorResult {
  hasFieldError: boolean;
  field: string | undefined;
  translatedMessage: string;
  code: string;
}

export function extractFormError(error: unknown): FormErrorResult {
  const apiError = error instanceof ApiError ? error : ApiError.from(error);

  // Get translated message based on error code
  let translatedMessage = getErrorTranslation(
    i18n.t.bind(i18n),
    apiError.getCode()
  );

  // If translation is the default, try using the original message (if readable)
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
