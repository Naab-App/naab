import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import type { LocalizedMessageValues } from '@/utils/common/localized-message';

export interface LocalizedFormErrorOptions {
  i18nKey?: string;
  i18nValues?: LocalizedMessageValues;
  message: string;
  type?: string;
}

export function setLocalizedFormError<
  TFieldValues extends FieldValues,
  TTransformedValues extends FieldValues
>(
  form: UseFormReturn<TFieldValues, unknown, TTransformedValues>,
  field: Path<TFieldValues>,
  options: LocalizedFormErrorOptions
): void {
  const errorTypes =
    options.i18nKey || options.i18nValues
      ? {
          ...(options.i18nKey ? { i18nKey: options.i18nKey } : {}),
          ...(options.i18nValues
            ? { i18nValues: JSON.stringify(options.i18nValues) }
            : {})
        }
      : undefined;

  form.setError(field, {
    type: options.type ?? 'manual',
    message: options.message,
    types: errorTypes
  });

  requestAnimationFrame(() => {
    try {
      form.setFocus(field);
    } catch {
      void 0;
    }
  });
}
