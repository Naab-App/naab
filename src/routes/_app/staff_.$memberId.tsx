import { createFileRoute } from '@tanstack/react-router';

import { dentistsListQueryOptions } from '@/api/dentists';
import {
  groupedPermissionsQueryOptions,
  memberPermissionsQueryOptions
} from '@/api/permissions';
import { StaffDetailPage } from '@/pages/_app/staff-detail';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  loader: withRouteErrorHandling(async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(dentistsListQueryOptions()),
      context.queryClient.ensureQueryData(groupedPermissionsQueryOptions()),
      context.queryClient.ensureQueryData(
        memberPermissionsQueryOptions(params.memberId)
      )
    ]);
  }),
  component: StaffDetailPage
});
