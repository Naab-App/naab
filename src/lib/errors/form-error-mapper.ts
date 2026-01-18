import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import { ApiError } from './api-error';

export function mapErrorsToForm<TFieldValues extends FieldValues>(
  error: unknown,
  form: UseFormReturn<TFieldValues>,
  fieldMap?: Record<string, string>
): boolean {
  const apiError = error instanceof ApiError ? error : ApiError.from(error);

  if (!apiError.hasFieldErrors()) {
    return false;
  }

  const fieldErrors = apiError.getFieldErrors(fieldMap);

  for (const [field, message] of Object.entries(fieldErrors)) {
    form.setError(field as Path<TFieldValues>, {
      type: 'server',
      message
    });
  }

  return true;
}

export function setFormError<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  field: Path<TFieldValues>,
  message: string
): void {
  form.setError(field, {
    type: 'server',
    message
  });
}

export function setRootFormError<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  message: string
): void {
  form.setError('root' as Path<TFieldValues>, {
    type: 'server',
    message
  });
}

export function clearServerErrors<TFieldValues extends FieldValues>(
  form: UseFormReturn<TFieldValues>,
  fields?: Array<Path<TFieldValues>>
): void {
  const errors = form.formState.errors;
  const fieldsToCheck = fields ?? (Object.keys(errors) as Array<Path<TFieldValues>>);

  for (const field of fieldsToCheck) {
    const error = errors[field as keyof typeof errors];
    if (error && (error as { type?: string }).type === 'server') {
      form.clearErrors(field);
    }
  }
}

export interface FormErrorResult {
  hasFieldErrors: boolean;
  rootMessage: string | undefined;
  fieldErrors: Record<string, string>;
}

export function extractFormErrors(
  error: unknown,
  fieldMap?: Record<string, string>
): FormErrorResult {
  const apiError = error instanceof ApiError ? error : ApiError.from(error);

  if (!apiError.hasFieldErrors()) {
    return {
      hasFieldErrors: false,
      rootMessage: apiError.message,
      fieldErrors: {}
    };
  }

  return {
    hasFieldErrors: true,
    rootMessage: undefined,
    fieldErrors: apiError.getFieldErrors(fieldMap)
  };
}
