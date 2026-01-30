import { clinicMembersListQueryOptions } from '@/api/clinics/query-options';
import {
  groupedPermissionsQueryOptions,
  memberPermissionsQueryOptions
} from '@/api/permissions';
import { createFileRoute } from '@tanstack/react-router';

import { StaffDetailPage } from '@/pages/_app/staff-detail';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.prefetchQuery(clinicMembersListQueryOptions()),
      context.queryClient.prefetchQuery(groupedPermissionsQueryOptions()),
      context.queryClient.prefetchQuery(
        memberPermissionsQueryOptions(params.memberId)
      )
    ]);
  },
  component: StaffDetailPage
});
