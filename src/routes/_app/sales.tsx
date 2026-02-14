import { salesSearchSchema } from '@/schemas/routes/_app/sales';
import { createFileRoute } from '@tanstack/react-router';
import { SalesPage } from '@/pages/_app/sales';
import { loader } from '@/utils/pages/_app/sales';

export const Route = createFileRoute('/_app/sales')({
  loader,
  component: SalesPage,
  validateSearch: salesSearchSchema
});
