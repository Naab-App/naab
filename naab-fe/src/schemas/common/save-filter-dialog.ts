import { SAVED_FILTER_NAME_MAX_LENGTH } from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createSaveFilterFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, {
        message: t('common.advancedFilter.saveDialog.validation.nameRequired')
      })
      .max(SAVED_FILTER_NAME_MAX_LENGTH, {
        message: t('common.advancedFilter.saveDialog.validation.nameMax', {
          max: SAVED_FILTER_NAME_MAX_LENGTH
        })
      })
  });
}

export type SaveFilterFormSchema = z.infer<
  ReturnType<typeof createSaveFilterFormSchema>
>;
