import type { TFunction } from 'i18next';
import z from 'zod';

export function createMedicineFormSchema(t: TFunction) {
  return z.object({
    drugName: z
      .string()
      .trim()
      .min(1, {
        message: t('medicinesPage.addDialog.validation.drugNameRequired')
      })
      .max(255, {
        message: t('medicinesPage.addDialog.validation.drugNameMax')
      }),
    dosage: z.string().trim().optional().default(''),
    route: z.string().trim().optional().default(''),
    frequency: z.string().trim().optional().default(''),
    duration: z.string().trim().optional().default(''),
    specialInstructions: z.string().trim().optional().default('')
  });
}

export type MedicineFormValues = z.infer<
  ReturnType<typeof createMedicineFormSchema>
>;
