import type { FieldError } from 'react-hook-form';

interface FieldErrorEntry {
  path: string;
  error: FieldError;
}

function isFieldError(value: unknown): value is FieldError {
  return !!(
    value &&
    typeof value === 'object' &&
    ('type' in value || 'message' in value)
  );
}

export function collectFieldErrorEntries(
  value: unknown,
  parentPath = ''
): FieldErrorEntry[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  if (isFieldError(value)) {
    return parentPath ? [{ path: parentPath, error: value }] : [];
  }

  return Object.entries(value).flatMap(([key, childValue]) =>
    collectFieldErrorEntries(
      childValue,
      parentPath ? `${parentPath}.${key}` : key
    )
  );
}

export function buildFormFieldErrorSignature(
  entries: FieldErrorEntry[]
): string {
  return entries
    .map((entry) => {
      const type = typeof entry.error.type === 'string' ? entry.error.type : '';
      const message =
        typeof entry.error.message === 'string' ? entry.error.message : '';

      return `${entry.path}:${type}:${message}`;
    })
    .sort()
    .join('|');
}

export function buildFormSubmitErrorSignature(
  errors: unknown,
  submitCount: number
): string {
  const fieldSignature = buildFormFieldErrorSignature(
    collectFieldErrorEntries(errors)
  );

  return submitCount && fieldSignature
    ? `${submitCount}:${fieldSignature}`
    : '';
}
