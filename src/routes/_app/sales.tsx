import { createFileRoute } from '@tanstack/react-router';

import { SalesPage } from '@/pages/_app/sales';
import { salesSearchSchema } from '@/schemas/routes/_app/sales';

export const Route = createFileRoute('/_app/sales')({
  component: SalesPage,
  validateSearch: salesSearchSchema
});
