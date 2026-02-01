import { createFileRoute } from '@tanstack/react-router';

import { clinicStaffListQueryOptions } from '@/api/clinics';
import { dentistsListQueryOptions } from '@/api/dentists';
import { StaffPage } from '@/pages/_app/staff';
import { staffSearchSchema } from '@/schemas/routes/_app/staff';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/staff')({
  loader: withRouteErrorHandling(async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(dentistsListQueryOptions()),
      context.queryClient.ensureQueryData(clinicStaffListQueryOptions())
    ]);
  }),
  component: StaffPage,
  validateSearch: staffSearchSchema
});
