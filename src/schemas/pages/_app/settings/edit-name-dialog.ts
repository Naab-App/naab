import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditNameFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .min(2, {
        message: t('settings.editNameDialog.validation.nameMin')
      })
      .max(100, {
        message: t('settings.editNameDialog.validation.nameMax')
      })
  });
}

export type EditNameDialogFormSchema = z.infer<
  ReturnType<typeof createEditNameFormSchema>
>;
