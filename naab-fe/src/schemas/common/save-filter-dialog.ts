import { SAVED_FILTER_NAME_MAX_LENGTH } from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export type SaveFilterFormSchema = { name: string };

export function createSaveFilterFormSchema(t: TFunction) {
  const max = SAVED_FILTER_NAME_MAX_LENGTH;
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { message: t('common.advancedFilter.saveDialog.validation.nameRequired') })
      .max(max, { message: t('common.advancedFilter.saveDialog.validation.nameMax', { max }) })
  });
}
