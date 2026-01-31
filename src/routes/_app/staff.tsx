import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { createFileRoute } from '@tanstack/react-router';

import { StaffPage } from '@/pages/_app/staff';

export const Route = createFileRoute('/_app/staff')({
  component: StaffPage,
  validateSearch: staffSearchSchema
});
