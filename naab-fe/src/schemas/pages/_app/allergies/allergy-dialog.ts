import type { TFunction } from 'i18next';
import z from 'zod';

/** Resolved at validate-time so the form resolver stays stable while data stays current. */
export type AllergyFormDuplicateContext = () => {
  existingAllergies: { id: string; name: string }[];
  editingAllergyId: string | null;
};

export function createAllergyFormSchema(
  t: TFunction,
  getDuplicateContext?: AllergyFormDuplicateContext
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
      dangerLevel: z.enum(['danger', 'normal']),
      description: z
        .string()
        .trim()
        .max(500, {
          message: t('allergies.addAllergyDialog.validation.descriptionMax')
        })
        .optional()
        .nullable()
    })
    .superRefine((data, ctx) => {
      if (!getDuplicateContext) return;

      const { existingAllergies, editingAllergyId } = getDuplicateContext();
      const normalized = data.name.trim().toLowerCase();
      const duplicate = existingAllergies.some(
        (a) =>
          a.id !== editingAllergyId &&
          a.name.trim().toLowerCase() === normalized
      );

      if (duplicate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t('allergies.addAllergyDialog.validation.nameDuplicate'),
          path: ['name']
        });
      }
    });
}

export type AllergyFormSchema = z.infer<
  ReturnType<typeof createAllergyFormSchema>
>;
