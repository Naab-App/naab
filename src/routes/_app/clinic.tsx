import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { z } from 'zod';
import { loader } from '@/utils/pages/_app/clinic';

const clinicSearchSchema = z.object({
  tab: z.enum(['top-doctors', 'transactions', 'expenses']).optional()
});

export const Route = createFileRoute('/_app/clinic')({
  validateSearch: clinicSearchSchema,
  loader,
  component: lazyRouteComponent(
    () => import('@/pages/_app/clinic'),
    'ClinicPage'
  )
});
