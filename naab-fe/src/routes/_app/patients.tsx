import { patientsSearchSchema } from '@/schemas/routes/_app/patients';
import { createFileRoute } from '@tanstack/react-router';
import { PatientsPage } from '@/pages/_app/patients';

export const Route = createFileRoute('/_app/patients')({
  component: PatientsPage,
  validateSearch: patientsSearchSchema
});
