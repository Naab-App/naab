import { treatmentsSearchSchema } from '@/schemas/routes/_app/treatments';
import { createFileRoute } from '@tanstack/react-router';
import { TreatmentsPage } from '@/pages/_app/treatments';
import { loader } from '@/utils/pages/_app/treatments';

export const Route = createFileRoute('/_app/treatments')({
  loader,
  component: TreatmentsPage,
  validateSearch: treatmentsSearchSchema
});
