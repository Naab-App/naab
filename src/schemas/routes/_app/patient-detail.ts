import { z } from 'zod';

export const patientDetailSearchSchema = z.object({
  tab: z
    .enum([
      'patient-information',
      'teeth-diagram',
      'visit-history',
      'invoices',
      'prescriptions'
    ])
    .optional(),
  visitId: z.string().optional(),
  filters: z.string().optional()
});

export type PatientDetailSearch = z.infer<typeof patientDetailSearchSchema>;
