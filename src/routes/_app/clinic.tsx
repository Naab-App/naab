import { createFileRoute } from '@tanstack/react-router';
import { ClinicPage } from '@/pages/_app/clinic';
import { z } from 'zod';
import { loader } from '@/utils/pages/_app/clinic';

const clinicSearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions', 'expenses']).optional()
});

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  loader,
  component: ClinicPage
});
