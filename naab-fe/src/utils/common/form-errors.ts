import type { LocalizedFormErrorOptions } from '@/@types/common/utils/form-errors';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

export type { LocalizedFormErrorOptions } from '@/@types/common/utils/form-errors';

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
    if (!canAutoFocus()) {
      return;
    }

    try {
      form.setFocus(field);
    } catch {
      void 0;
    }
  });
}
