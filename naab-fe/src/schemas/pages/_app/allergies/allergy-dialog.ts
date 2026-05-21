import {
  type UniqueNameDuplicateContext,
  superRefineUniqueName
} from '@/schemas/common/unique-name-refine';
import { ALLERGY_DANGER_LEVELS } from '@naab/shared/clinical';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createAllergyFormSchema(
  t: TFunction,
  getDuplicateContext?: UniqueNameDuplicateContext
) {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(1, {
          message: t('allergies.addAllergyDialog.validation.nameRequired')
        })
        .max(100, {
          message: t('allergies.addAllergyDialog.validation.nameMax')
        }),
      dangerLevel: z.enum(ALLERGY_DANGER_LEVELS),
      description: z
        .string()
        .trim()
        .max(500, {
          message: t('allergies.addAllergyDialog.validation.descriptionMax')
        })
        .optional()
        .nullable()
    })
    .superRefine(
      superRefineUniqueName(
        getDuplicateContext,
        t,
        'allergies.addAllergyDialog.validation.nameDuplicate'
      )
    );
}

export type AllergyFormSchema = z.infer<
  ReturnType<typeof createAllergyFormSchema>
>;
