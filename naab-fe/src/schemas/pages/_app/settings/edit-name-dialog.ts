import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditNameFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(DISPLAY_NAME_MIN_LENGTH, {
        message: t('settings.editNameDialog.validation.nameMin')
      })
      .max(DISPLAY_NAME_MAX_LENGTH, {
        message: t('settings.editNameDialog.validation.nameMax')
      })
  });
}

export type EditNameDialogFormSchema = z.infer<
  ReturnType<typeof createEditNameFormSchema>
>;
