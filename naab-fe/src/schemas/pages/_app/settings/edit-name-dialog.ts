import { createDisplayNameSchema } from '@/schemas/common/display-name';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditNameFormSchema(t: TFunction) {
  return z.object({
    name: createDisplayNameSchema({
      min: t('settings.editNameDialog.validation.nameMin'),
      max: t('settings.editNameDialog.validation.nameMax')
    })
  });
}

export type EditNameDialogFormSchema = z.infer<
  ReturnType<typeof createEditNameFormSchema>
>;
