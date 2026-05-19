import { reportsSearchSchema } from '@/schemas/routes/_app/reports';
import { createFileRoute } from '@tanstack/react-router';
import { ReportsPage } from '@/pages/_app/reports';

export const Route = createFileRoute('/_app/reports')({
  component: ReportsPage,
  validateSearch: reportsSearchSchema
});
