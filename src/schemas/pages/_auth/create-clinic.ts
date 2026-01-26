import type { TFunction } from 'i18next';
import z from 'zod';

export function createClinicFormSchema(t: TFunction) {
  return z.object({
    clinicName: z
      .string({ message: t('createClinic.validation.clinicNameRequired') })
      .min(1, { message: t('createClinic.validation.clinicNameRequired') })
      .min(3, { message: t('createClinic.validation.clinicNameMin') })
      .max(50, { message: t('createClinic.validation.clinicNameMax') })
  });
}

export type CreateClinicFormSchema = z.infer<
  ReturnType<typeof createClinicFormSchema>
>;
