import { reportsSearchSchema } from '@/schemas/routes/_app/reports';
import { createFileRoute } from '@tanstack/react-router';
import { ReportsPage } from '@/pages/_app/reports';
import { loader } from '@/utils/pages/_app/reports';

export const Route = createFileRoute('/_app/reports')({
  loader,
  component: ReportsPage,
  validateSearch: reportsSearchSchema
});
