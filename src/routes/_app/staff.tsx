import { clinicMembersListQueryOptions } from '@/api/clinics/query-options';
import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { createFileRoute } from '@tanstack/react-router';

import { StaffPage } from '@/pages/_app/staff';

export const Route = createFileRoute('/_app/staff')({
  loader: async ({ context }) => {
    await context.queryClient.prefetchQuery(clinicMembersListQueryOptions());
  },
  component: StaffPage,
  validateSearch: staffSearchSchema
});
