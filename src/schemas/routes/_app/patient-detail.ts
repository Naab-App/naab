import { z } from 'zod';

export const patientDetailSearchSchema = z.object({
  tab: z
    .enum([
      'patient-information',
      'treatment-plans',
      'appointment-history',
      'invoices'
    ])
    .optional()
});

export type PatientDetailSearch = z.infer<typeof patientDetailSearchSchema>;
