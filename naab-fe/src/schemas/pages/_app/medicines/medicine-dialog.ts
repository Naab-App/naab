import type { TFunction } from 'i18next';
import z from 'zod';

const optionalTrimmedString = z.string().trim().default('');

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
    dosage: optionalTrimmedString,
    route: optionalTrimmedString,
    frequency: optionalTrimmedString,
    duration: optionalTrimmedString,
    specialInstructions: optionalTrimmedString
  });
}

export type MedicineFormValues = z.infer<
  ReturnType<typeof createMedicineFormSchema>
>;

export const medicineFormEmptyValues: MedicineFormValues = {
  drugName: '',
  dosage: '',
  route: '',
  frequency: '',
  duration: '',
  specialInstructions: ''
};

export function medicineFormValuesToMutationBody(values: MedicineFormValues) {
  return {
    drugName: values.drugName,
    dosage: values.dosage || null,
    route: values.route || null,
    frequency: values.frequency || null,
    duration: values.duration || null,
    specialInstructions: values.specialInstructions || null
  };
}
