import type { TFunction } from 'i18next';
import z from 'zod';

export function createPrescriptionFormSchema(t: TFunction) {
  return z.object({
    clinicalDiagnosis: z.string().trim().nullable().optional(),
    drugNames: z
      .array(z.string().trim().min(1))
      .min(1, {
        message: t(
          'patientDetail.prescriptions.dialog.validation.atLeastOneMedication'
        )
      })
  });
}

export type PrescriptionFormValues = z.infer<
  ReturnType<typeof createPrescriptionFormSchema>
>;
