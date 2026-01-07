import { z } from 'zod';

export const patientDetailSearchSchema = z.object({
  tab: z
    .enum([
      'patient-information',
      'treatment-plans',
      'appointment-history'
    ])
    .optional()
});

export type PatientDetailSearch = z.infer<typeof patientDetailSearchSchema>;
