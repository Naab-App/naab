import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { createFileRoute } from '@tanstack/react-router';
import { StaffPage } from '@/pages/_app/staff';
import { loader } from '@/utils/pages/_app/staff';

export const Route = createFileRoute('/_app/staff')({
  loader,
  component: StaffPage,
  validateSearch: staffSearchSchema
});
